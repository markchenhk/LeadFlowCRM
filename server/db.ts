import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// Use external PostgreSQL database
const databaseUrl = "postgresql://easyleadflow:Easyleadflow123!@47.254.120.218:8765/easyleadflow";

if (!databaseUrl) {
  throw new Error(
    "Database URL must be set for PostgreSQL connection.",
  );
}

export const pool = new Pool({ 
  connectionString: databaseUrl,
  ssl: false, // External server doesn't require SSL
  max: 20, // Maximum number of clients in pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return error after 2 seconds if connection could not be established
});

export const db = drizzle(pool, { schema });