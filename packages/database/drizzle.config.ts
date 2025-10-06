import type { Config } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config({ path: '../../.env' });

export default {
  schema: './src/postgres/modules/*/schema.ts',
  out: './migrations',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env["POSTGRES_URL"]!,
  },
  verbose: true,
  strict: true,
} satisfies Config;