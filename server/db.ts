import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// Determine which database to use
const useRemotePostgres = process.env.USE_REMOTE_POSTGRES === 'true';
const remoteDbUrl = `postgresql://easyleadflow:${process.env.POSTGRES_PASSWORD}@47.254.120.218:8765/easyleadflow`;

let DATABASE_URL: string;

if (useRemotePostgres) {
  if (!process.env.POSTGRES_PASSWORD) {
    throw new Error(
      "POSTGRES_PASSWORD must be set to connect to the remote PostgreSQL server.",
    );
  }
  DATABASE_URL = remoteDbUrl;
  console.log('🔗 Using remote PostgreSQL server at 47.254.120.218');
} else {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be set. Please provision a database or set USE_REMOTE_POSTGRES=true.",
    );
  }
  DATABASE_URL = process.env.DATABASE_URL;
  console.log('🔗 Using Local PostgreSQL database');
}

export const pool = new Pool({ 
  connectionString: DATABASE_URL,
  ssl: useRemotePostgres ? false : true, // Remote server: no SSL, Neon: SSL required
  max: 10, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: useRemotePostgres ? 10000 : 5000, // Longer timeout for remote
  query_timeout: 10000, // Query timeout
});

// Test the connection
pool.on('connect', () => {
  console.log('✅ Database connection established successfully');
});

pool.on('error', (err) => {
  console.error('❌ Database connection error:', err.message);
});

export const db = drizzle(pool, { schema });