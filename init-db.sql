-- Initialize EasyLeadFlow database
-- This script runs when the PostgreSQL container starts for the first time

-- Create sessions table for express-session
CREATE TABLE IF NOT EXISTS sessions (
  sid VARCHAR NOT NULL COLLATE "default",
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL,
  PRIMARY KEY (sid)
);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON sessions (expire);

-- The application will create other tables via Drizzle migrations
-- This just ensures the sessions table exists for authentication