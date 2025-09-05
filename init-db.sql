-- Initialize EasyLeadFlow database
-- This script runs when the PostgreSQL container starts for the first time

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create sessions table for express-session
CREATE TABLE IF NOT EXISTS sessions (
  sid VARCHAR NOT NULL COLLATE "default",
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL,
  PRIMARY KEY (sid)
);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON sessions (expire);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE,
  password TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMP,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  google_id TEXT UNIQUE,
  profile_image TEXT,
  auth_provider TEXT DEFAULT 'local',
  credits INTEGER DEFAULT 0,
  credit_threshold INTEGER DEFAULT 20,
  auto_refill BOOLEAN DEFAULT false,
  subscription_id VARCHAR,
  stripe_customer_id VARCHAR,
  subscription_plan TEXT DEFAULT 'free',
  subscription_status TEXT DEFAULT 'active',
  billing_cycle TEXT DEFAULT 'monthly',
  trial_ends_at TIMESTAMP,
  subscription_ends_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Companies table
CREATE TABLE IF NOT EXISTS companies (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  website TEXT NOT NULL,
  description TEXT,
  industry TEXT,
  size TEXT,
  location TEXT,
  last_crawled_at TIMESTAMP,
  contact_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id VARCHAR NOT NULL REFERENCES companies(id),
  name TEXT,
  email TEXT NOT NULL,
  title TEXT,
  department TEXT,
  phone TEXT,
  linkedin_url TEXT,
  source TEXT,
  is_verified BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'discovered',
  notes TEXT,
  tags TEXT[],
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Crawl sessions table
CREATE TABLE IF NOT EXISTS crawl_sessions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id VARCHAR NOT NULL REFERENCES companies(id),
  url TEXT NOT NULL,
  status TEXT NOT NULL,
  emails_found INTEGER DEFAULT 0,
  pages_scanned INTEGER DEFAULT 0,
  errors JSONB,
  started_at TIMESTAMP DEFAULT NOW() NOT NULL,
  completed_at TIMESTAMP
);

-- Global API settings table
CREATE TABLE IF NOT EXISTS global_api_settings (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  service_name TEXT NOT NULL UNIQUE,
  is_enabled BOOLEAN DEFAULT false,
  api_key TEXT,
  base_url TEXT NOT NULL,
  requests_used INTEGER DEFAULT 0,
  requests_limit INTEGER DEFAULT 0,
  last_used_at TIMESTAMP,
  settings JSONB,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- User sessions table
CREATE TABLE IF NOT EXISTS user_sessions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- API service settings table
CREATE TABLE IF NOT EXISTS api_service_settings (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  service_name TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  api_key TEXT,
  base_url TEXT NOT NULL,
  requests_used INTEGER DEFAULT 0,
  requests_limit INTEGER DEFAULT 0,
  last_used_at TIMESTAMP,
  settings JSONB,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Credit usage table
CREATE TABLE IF NOT EXISTS credit_usage (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL,
  credits_used INTEGER NOT NULL,
  company_id VARCHAR REFERENCES companies(id),
  contact_id VARCHAR REFERENCES contacts(id),
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Visitor analytics table
CREATE TABLE IF NOT EXISTS visitor_analytics (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address VARCHAR(45),
  user_agent TEXT,
  referer TEXT,
  page_path TEXT NOT NULL,
  session_id VARCHAR(36),
  country VARCHAR(2),
  city TEXT,
  browser TEXT,
  os TEXT,
  device TEXT,
  is_bot BOOLEAN DEFAULT false,
  duration INTEGER,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Subscription plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  credits_per_month INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  billing_cycle TEXT NOT NULL,
  features JSONB,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Billing history table
CREATE TABLE IF NOT EXISTS billing_history (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  subscription_plan_id VARCHAR REFERENCES subscription_plans(id),
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT NOT NULL,
  billing_date DATE NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  payment_method TEXT,
  stripe_invoice_id TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Credit transactions table
CREATE TABLE IF NOT EXISTS credit_transactions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  balance INTEGER NOT NULL,
  description TEXT NOT NULL,
  reference_id VARCHAR,
  reference_type TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- User preferences table
CREATE TABLE IF NOT EXISTS user_preferences (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL UNIQUE REFERENCES users(id),
  low_credit_notification BOOLEAN DEFAULT true,
  low_credit_threshold INTEGER DEFAULT 20,
  email_notifications BOOLEAN DEFAULT true,
  marketing_emails BOOLEAN DEFAULT false,
  timezone TEXT DEFAULT 'UTC',
  language TEXT DEFAULT 'en',
  theme TEXT DEFAULT 'system',
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_companies_user_id ON companies(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_company_id ON contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_crawl_sessions_company_id ON crawl_sessions(company_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token);
CREATE INDEX IF NOT EXISTS idx_api_service_settings_user_id ON api_service_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_usage_user_id ON credit_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_visitor_analytics_session_id ON visitor_analytics(session_id);
CREATE INDEX IF NOT EXISTS idx_visitor_analytics_created_at ON visitor_analytics(created_at);
CREATE INDEX IF NOT EXISTS idx_billing_history_user_id ON billing_history(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions(user_id);

-- Insert default subscription plans
INSERT INTO subscription_plans (name, display_name, credits_per_month, price, billing_cycle, features, sort_order) VALUES
('free', 'Free', 50, 0.00, 'monthly', '["Basic lead discovery", "50 credits per month", "Email support"]', 1),
('starter', 'Starter', 500, 29.00, 'monthly', '["Advanced lead discovery", "500 credits per month", "Email support", "Export to CSV"]', 2),
('pro', 'Professional', 2000, 99.00, 'monthly', '["Premium lead discovery", "2000 credits per month", "Priority support", "Export to CSV", "API access", "Advanced filters"]', 3),
('enterprise', 'Enterprise', 10000, 299.00, 'monthly', '["Unlimited lead discovery", "10000 credits per month", "Dedicated support", "Export to CSV", "API access", "Advanced filters", "Custom integrations"]', 4)
ON CONFLICT (name) DO NOTHING;