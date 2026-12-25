// Windows-only data snapshot. No plaintext on disk and no writes to the source.
import {spawnSync} from 'node:child_process';
import {readFileSync, readdirSync, writeFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync, gunzipSync} from 'node:zlib';
import {PGlite} from '@electric-sql/pglite';
import {neon} from '@neondatabase/serverless';

const tables = ['tracking_visitors', 'tracking_sessions', 'tracking_events',
  'leads', 'feature_flags', 'promotions'];
const directory = join(process.env.LOCALAPPDATA, 'Autoparts', 'Backups');

function protect(input, operation) {
  const script = `
    $ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.Security
    $bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd())
    $result = [Security.Cryptography.ProtectedData]::${operation}($bytes, $null, 'CurrentUser')
    [Console]::Write([Convert]::ToBase64String($result))
  `;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
    {input: input.toString('base64'), windowsHide: true, maxBuffer: 64 * 1024 * 1024});
  if (result.status !== 0 || !result.stdout.length) throw Error('DPAPI operation failed');
  return Buffer.from(result.stdout.toString(), 'base64');
}

async function snapshot() {
  const sql = neon(process.env.DATABASE_URL);
  const data = await sql.transaction([
    ...tables.map(table => sql.query(
      `select coalesce(json_agg(t), '[]'::json)::text as payload, count(*)::int as total from public.${table} t`
    )),
    sql.query('select last_value::text, is_called from public.leads_request_number_seq')
  ], {readOnly: true, isolationLevel: 'RepeatableRead'});
  const bytes = protect(gzipSync(JSON.stringify(data)), 'Protect');
  mkdirSync(directory, {recursive: true});
  const name = `snapshot-${Date.now()}.dpapi`;
  writeFileSync(join(directory, name), bytes, {flag: 'wx'});
  console.log('Encrypted snapshot:', name);
  return name;
}

async function verify(name) {
  if (!/^snapshot-\d+\.dpapi$/.test(name)) throw Error('Invalid snapshot name');
  const bytes = readFileSync(join(directory, name));
  const data = JSON.parse(gunzipSync(protect(bytes, 'Unprotect')).toString());
  const pg = new PGlite();
  try {
    for (const migration of readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort()) {
      await pg.exec(readFileSync(join('drizzle', migration), 'utf8'));
    }
    await pg.exec('delete from feature_flags');
    for (const [index, table] of tables.entries()) {
      const [{payload, total}] = data[index];
      const result = await pg.query(
        `insert into ${table} select * from json_populate_recordset(null::${table}, $1::json)`, [payload]);
      if (result.affectedRows !== total) throw Error('Row count mismatch');
    }
    const [seq] = data.at(-1);
    await pg.query("select setval('leads_request_number_seq', $1::bigint, $2::boolean)",
      [seq.last_value, seq.is_called]);
    console.log('Verified restore of six business tables and lead sequence in memory.');
  } finally {
    await pg.close();
  }
}

try {
  await verify(process.argv[2] || await snapshot());
} catch (error) {
  console.error('Snapshot or restore failed', error.code ?? error.name);
  process.exitCode = 1;
}
