import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"), // "user" or "admin"
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  domain: text("domain").notNull().unique(),
  website: text("website").notNull(),
  description: text("description"),
  industry: text("industry"),
  size: text("size"),
  location: text("location"),
  lastCrawledAt: timestamp("last_crawled_at"),
  contactCount: integer("contact_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").references(() => companies.id).notNull(),
  name: text("name"),
  email: text("email").notNull(),
  title: text("title"),
  department: text("department"),
  phone: text("phone"),
  linkedinUrl: text("linkedin_url"),
  source: text("source"), // which page the email was found on
  isVerified: boolean("is_verified").default(false),
  status: text("status").default("discovered"), // discovered, contacted, responded, qualified
  notes: text("notes"),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const crawlSessions = pgTable("crawl_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").references(() => companies.id).notNull(),
  url: text("url").notNull(),
  status: text("status").notNull(), // pending, crawling, completed, failed
  emailsFound: integer("emails_found").default(0),
  pagesScanned: integer("pages_scanned").default(0),
  errors: jsonb("errors"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// Global API settings that apply to all users
export const globalApiSettings = pgTable("global_api_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  serviceName: text("service_name").notNull().unique(), // publio, hunter, etc.
  isEnabled: boolean("is_enabled").default(false),
  apiKey: text("api_key"), // encrypted API key
  baseUrl: text("base_url").notNull(),
  requestsUsed: integer("requests_used").default(0),
  requestsLimit: integer("requests_limit").default(0),
  lastUsedAt: timestamp("last_used_at"),
  settings: jsonb("settings"), // service-specific settings
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User sessions table for authentication
export const userSessions = pgTable("user_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiServiceSettings = pgTable("api_service_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  serviceName: text("service_name").notNull(), // publrio, hunter, etc.
  isEnabled: boolean("is_enabled").default(false),
  apiKey: text("api_key"), // encrypted API key
  baseUrl: text("base_url").notNull(),
  requestsUsed: integer("requests_used").default(0),
  requestsLimit: integer("requests_limit").default(0),
  lastUsedAt: timestamp("last_used_at"),
  settings: jsonb("settings"), // service-specific settings
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Relations
export const companiesRelations = relations(companies, ({ many }) => ({
  contacts: many(contacts),
  crawlSessions: many(crawlSessions),
}));

export const contactsRelations = relations(contacts, ({ one }) => ({
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
}));

export const crawlSessionsRelations = relations(crawlSessions, ({ one }) => ({
  company: one(companies, {
    fields: [crawlSessions.companyId],
    references: [companies.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  apiServiceSettings: many(apiServiceSettings),
  sessions: many(userSessions),
}));

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, {
    fields: [userSessions.userId],
    references: [users.id],
  }),
}));

export const apiServiceSettingsRelations = relations(apiServiceSettings, ({ one }) => ({
  user: one(users, {
    fields: [apiServiceSettings.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastCrawledAt: true,
  contactCount: true,
});

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCrawlSessionSchema = createInsertSchema(crawlSessions).omit({
  id: true,
  startedAt: true,
  completedAt: true,
});

export const insertApiServiceSettingsSchema = createInsertSchema(apiServiceSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  requestsUsed: true,
  lastUsedAt: true,
});

export const insertGlobalApiSettingsSchema = createInsertSchema(globalApiSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  requestsUsed: true,
  lastUsedAt: true,
});

export const insertUserSessionSchema = createInsertSchema(userSessions).omit({
  id: true,
  createdAt: true,
});

// Login schemas
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["user", "admin"]).default("user"),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

export type Contact = typeof contacts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;

export type CrawlSession = typeof crawlSessions.$inferSelect;
export type InsertCrawlSession = z.infer<typeof insertCrawlSessionSchema>;

export type ApiServiceSettings = typeof apiServiceSettings.$inferSelect;
export type InsertApiServiceSettings = z.infer<typeof insertApiServiceSettingsSchema>;

export type GlobalApiSettings = typeof globalApiSettings.$inferSelect;
export type InsertGlobalApiSettings = z.infer<typeof insertGlobalApiSettingsSchema>;

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = z.infer<typeof insertUserSessionSchema>;

export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
