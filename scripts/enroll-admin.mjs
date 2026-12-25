import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {hash} from '@node-rs/argon2';
import {Secret, TOTP} from 'otpauth';

if (!process.stdin.isTTY || !process.stdout.isTTY || !process.env.AUTOPARTS_CLI ||
    !process.env.AUTOPARTS_DEPLOYMENT || !process.env.AUTOPARTS_NEW_PASSWORD) {
  throw Error('Run scripts/enroll-admin.ps1 in a private terminal.');
}
const passwordHash = await hash(process.env.AUTOPARTS_NEW_PASSWORD, {
  memoryCost: 65536, timeCost: 3, parallelism: 1
});
delete process.env.AUTOPARTS_NEW_PASSWORD;

function vercel(args, input) {
  const result = spawnSync(process.execPath, [process.env.AUTOPARTS_CLI, ...args],
    {input, windowsHide: true, encoding: 'utf8'});
  return result.status === 0;
}

const secret = new Secret({size: 20});
const otp = new TOTP({issuer: 'Autoparts', label: 'Admin', secret});
const prompt = createInterface({input: process.stdin, output: process.stdout});
console.log('Add this time-based key to your authenticator. Store a recovery copy securely.');
console.log(secret.base32);
const token = await prompt.question('Enter the six-digit code to enable MFA on production: ');
prompt.close();
console.clear();
if (otp.validate({token: token.trim(), window: 1}) === null) {
  throw Error('Code not verified. Nothing changed.');
}

const keys = [];
for (const [name, value] of [['ADMIN_TOTP_SECRET', secret.base32], ['ADMIN_PASSWORD_HASH', passwordHash]]) {
  if (!vercel(['env', 'add', name, '-e', 'production', '--sensitive', '--yes'], value)) {
    for (const key of keys) vercel(['env', 'remove', key, 'production', '--yes']);
    throw Error('Check the production environment variable names. No redeployment requested.');
  }
  keys.push(name);
}
if (!vercel(['redeploy', process.env.AUTOPARTS_DEPLOYMENT, '-e', 'production'])) {
  throw Error('Secrets configured. Check deployment status before retrying.');
}
console.log('Deployment completed. Verify login, then remove the legacy ADMIN_PASSWORD from Vercel.');
