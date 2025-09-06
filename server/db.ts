import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// Use Replit PostgreSQL database
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Database URL must be set for PostgreSQL connection.",
  );
}

// Determine SSL configuration based on database URL
const shouldUseSSL = databaseUrl.includes('neon.tech') ||
                     databaseUrl.includes('amazonaws.com') ||
                     (process.env.DATABASE_SSL === 'true');

// Don't use SSL for local Docker containers
const isLocalDocker = databaseUrl.includes('postgres:5432') ||
                      databaseUrl.includes('localhost:') ||
                      databaseUrl.includes('127.0.0.1:');

const sslConfig = shouldUseSSL && !isLocalDocker ? { rejectUnauthorized: false } : false;

console.log('🔗 Database connection config:', {
  url: databaseUrl.replace(/:[^:@]*@/, ':***@'), // Hide password in logs
  ssl: sslConfig ? 'enabled' : 'disabled',
  isLocalDocker
});

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: sslConfig,
  max: 20, // Maximum number of clients in pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Return error after 10 seconds if connection could not be established
});

export const db = drizzle(pool, { schema });