import 'server-only';

import {neon} from '@neondatabase/serverless';
import {drizzle, type NeonHttpDatabase} from 'drizzle-orm/neon-http';
import * as schema from './schema';

let database: NeonHttpDatabase<typeof schema> | undefined;

export function getDatabase(): NeonHttpDatabase<typeof schema> {
  if (database) {
    return database;
  }

  const databaseUrl = process.env.RUNTIME_DATABASE_URL ||
    (process.env.VERCEL_ENV !== 'production' ? process.env.DATABASE_URL : undefined);

  if (!databaseUrl) {
    throw new Error('Runtime database is not configured');
  }

  database = drizzle(neon(databaseUrl), {schema});
  return database;
}
