import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { sql } from 'drizzle-orm';


import * as authSchema from './modules/auth/schema';
import * as companySchema from './modules/company/schema';
import * as candidateSchema from './modules/candidate/schema';

import { log } from '../shared/logger'


export const schema = {
  ...authSchema,
  ...companySchema,
  ...candidateSchema,
}

export type PostgresDatabase = PostgresJsDatabase<typeof schema>;

// connect to postgres
export interface DatabaseConfig {
  connectionString: string;
  maxConnections?: number;
  idleTimeout?: number;
  ssl?: boolean;
}

// Create connection pool
let connectionPool: postgres.Sql | null = null;
let db: PostgresDatabase | null = null;


export function createPostgresConnection(config: DatabaseConfig) {
  if (connectionPool) {
    return { connectionPool, db: db! };
  }

  connectionPool = postgres(config.connectionString, {
    max: config.maxConnections || 20,
    idle_timeout: config.idleTimeout || 20,
    ssl: !!config.ssl,
  });

  db = drizzle(connectionPool, { schema });

  return { connectionPool, db };
}

export async function closeConnection() {
  if (connectionPool) {
    await connectionPool.end();
    connectionPool = null;
    db = null;
  }
}

export async function runMigrations(migrationsFolder = './migrations') {
  if (!db) {
    throw new Error('Database connection not initialized');
  }

  await migrate(db, { migrationsFolder });
}

export async function healthCheck(): Promise<boolean> {
  if (!db) return false;

  try {
    await db.execute(sql`SELECT 1`);
    log.info('Postgres connection is healthy', {
      component: 'database:Postgres',
    });
    return true;
  } catch (error) {
    log.error('Postgres health check failed:', error,{
      component: 'database:Postgres',
      error: (error as Error).message,
    });
    return false;
  }
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database connection not initialized. Call createConnection() first.');
  }
  return db;
}