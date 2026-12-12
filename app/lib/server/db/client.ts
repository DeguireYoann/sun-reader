import 'server-only';

import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { SCHEMA_STATEMENTS } from './schema';

// Set by Vercel's Neon integration. Server only: never prefix with NEXT_PUBLIC_.
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

/** Without a connection string (local dev, CI build), persistence is a silent no-op. */
export const isDbEnabled = DATABASE_URL !== '';

type Sql = NeonQueryFunction<false, false>;

let sqlClient: Sql | null = null;
let schemaReady: Promise<void> | null = null;

function client(): Sql {
  if (!isDbEnabled) throw new Error('DATABASE_URL is not set');
  sqlClient ??= neon(DATABASE_URL);
  return sqlClient;
}

/** Creates missing tables once per server instance (idempotent DDL in one transaction). */
export async function getDb(): Promise<Sql> {
  const sql = client();
  schemaReady ??= sql
    .transaction(SCHEMA_STATEMENTS.map((stmt) => sql.query(stmt)))
    .then(() => undefined)
    .catch((err) => {
      schemaReady = null; // retry on the next call
      throw err;
    });
  await schemaReady;
  return sql;
}
