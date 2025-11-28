import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb, decimal, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").unique(),
  password: text("password"),
  role: text("role").notNull().default("user"), // "user" or "admin"
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  email: text("email"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  // OAuth fields
  googleId: text("google_id").unique(),
  profileImage: text("profile_image"),
  authProvider: text("auth_provider").default("local"), // "local", "google"
  // Credit system
  credits: integer("credits").default(0),
  creditThreshold: integer("credit_threshold").default(20), // Alert when below this
  autoRefill: boolean("auto_refill").default(false),
  // Subscription
  subscriptionId: varchar("subscription_id"),
  stripeCustomerId: varchar("stripe_customer_id"),
  subscriptionPlan: text("subscription_plan").default("free"), // free, starter, pro, enterprise
  subscriptionStatus: text("subscription_status").default("active"), // active, cancelled, expired
  billingCycle: text("billing_cycle").default("monthly"), // monthly, yearly
  subscriptionEndsAt: timestamp("subscription_ends_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  website: text("website").notNull(),
  description: text("description"),
  industry: text("industry"),
  size: text("size"),
  location: text("location"),
  email: text("email"), // company general/contact email
  lastCrawledAt: timestamp("last_crawled_at"),
  contactCount: integer("contact_count").default(0),
  odooStatus: text("odoo_status"), // 'exists', 'new', or null if not checked
  odooCheckedAt: timestamp("odoo_checked_at"), // when the Odoo status was last verified
  odooId: integer("odoo_id"), // Odoo partner ID (External ID)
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

// Credit Usage Tracking
export const creditUsage = pgTable("credit_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  actionType: text("action_type").notNull(), // "company_search", "individual_search"
  creditsUsed: integer("credits_used").notNull(),
  companyId: varchar("company_id").references(() => companies.id),
  contactId: varchar("contact_id").references(() => contacts.id),
  description: text("description"),
  metadata: jsonb("metadata"), // additional context
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Website Visitor Analytics
export const visitorAnalytics = pgTable("visitor_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ipAddress: varchar("ip_address", { length: 45 }), // supports IPv4 and IPv6
  userAgent: text("user_agent"),
  referer: text("referer"),
  pagePath: text("page_path").notNull(),
  sessionId: varchar("session_id", { length: 36 }), // UUID for session tracking
  country: varchar("country", { length: 2 }), // ISO country code
  city: text("city"),
  browser: text("browser"),
  os: text("os"),
  device: text("device"), // desktop, mobile, tablet
  isBot: boolean("is_bot").default(false),
  duration: integer("duration"), // time spent on page in seconds
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Subscription Plans Definition
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(), // "free", "starter", "pro", "enterprise"
  displayName: text("display_name").notNull(),
  creditsPerMonth: integer("credits_per_month").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  billingCycle: text("billing_cycle").notNull(), // "monthly", "yearly"
  features: jsonb("features"), // JSON array of features
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Billing History
export const billingHistory = pgTable("billing_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  subscriptionPlanId: varchar("subscription_plan_id").references(() => subscriptionPlans.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("USD"),
  status: text("status").notNull(), // "pending", "paid", "failed", "refunded"
  billingDate: date("billing_date").notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  paymentMethod: text("payment_method"), // "card", "paypal", etc.
  stripeInvoiceId: text("stripe_invoice_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Credit Transactions (for tracking credit additions/deductions)
export const creditTransactions = pgTable("credit_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // "purchase", "usage", "refund", "bonus", "trial"
  amount: integer("amount").notNull(), // positive for additions, negative for deductions
  balance: integer("balance").notNull(), // balance after this transaction
  description: text("description").notNull(),
  referenceId: varchar("reference_id"), // billing_history.id, credit_usage.id, etc.
  referenceType: text("reference_type"), // "billing", "usage", "manual", etc.
  expiresAt: timestamp("expires_at"), // for trial credits
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User Preferences for account management
export const userPreferences = pgTable("user_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  lowCreditNotification: boolean("low_credit_notification").default(true),
  lowCreditThreshold: integer("low_credit_threshold").default(20),
  emailNotifications: boolean("email_notifications").default(true),
  marketingEmails: boolean("marketing_emails").default(false),
  timezone: text("timezone").default("UTC"),
  language: text("language").default("en"),
  theme: text("theme").default("system"), // "light", "dark", "system"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// AI Lead Finder Configuration
export const leadFinderConfig = pgTable("lead_finder_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  standardAttributes: jsonb("standard_attributes"), // { industry: { enabled: true, weight: 40 }, ... }
  customAttributes: jsonb("custom_attributes"), // [{ id: "...", name: "VC Funded", prompt: "...", weight: 15, enabled: true }, ...]
  keywords: jsonb("keywords"), // [{ id: "...", keyword: "SaaS", weight: 20, enabled: true }, ...]
  minConfidenceThreshold: integer("min_confidence_threshold").default(60),
  analysisDepth: text("analysis_depth").default("standard"), // quick, standard, deep
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Company Analysis Results (AI-extracted attributes)
export const companyAnalysis = pgTable("company_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").references(() => companies.id).notNull().unique(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  attributes: jsonb("attributes"), // { industry: "FinTech", companySize: "100-500", ... }
  customAttributeResults: jsonb("custom_attribute_results"), // { "VC Funded": true, ... }
  confidenceScores: jsonb("confidence_scores"), // { industry: 95, companySize: 80, ... }
  analysisDate: timestamp("analysis_date").defaultNow().notNull(),
  llmModel: text("llm_model"), // which model was used
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Lead Recommendations
export const leadRecommendations = pgTable("lead_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  sourceCompanyId: varchar("source_company_id").references(() => companies.id), // which company was analyzed
  recommendedCompanyName: text("recommended_company_name").notNull(),
  recommendedDomain: text("recommended_domain").notNull(),
  industry: text("industry"),
  companySize: text("company_size"),
  location: text("location"),
  matchScore: integer("match_score"), // 0-100
  matchingAttributes: jsonb("matching_attributes"), // which attributes matched
  llmReasoning: text("llm_reasoning"), // why LLM recommended this
  verificationStatus: text("verification_status").default("pending"), // pending, verified, failed
  verificationDetails: jsonb("verification_details"), // domain check results
  status: text("status").default("pending"), // pending, accepted, rejected, saved
  acceptedAsCompanyId: varchar("accepted_as_company_id").references(() => companies.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// LinkedIn Search History
export const linkedinSearchHistory = pgTable("linkedin_search_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  searchType: text("search_type").notNull(), // "company" or "post"
  searchParams: jsonb("search_params").notNull(), // query, name, industry, location, etc.
  resultsCount: integer("results_count").default(0),
  results: jsonb("results").notNull(), // array of company results
  creditsUsed: integer("credits_used").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Email Discovery Search History
export const emailDiscoveryHistory = pgTable("email_discovery_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  searchType: text("search_type").notNull(), // "domain" or "people"
  searchParams: jsonb("search_params").notNull(), // domain, filters, etc.
  emailsFound: integer("emails_found").default(0),
  servicesUsed: text("services_used").array(), // which APIs were used
  results: jsonb("results").notNull(), // array of discovered contacts
  creditsUsed: integer("credits_used").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Blog Categories
export const blogCategories = pgTable("blog_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  color: text("color").default("#3B82F6"),
  icon: text("icon").default("FileText"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Blog Posts
export const blogPosts = pgTable("blog_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt"),
  content: text("content").notNull(),
  coverImage: text("cover_image"),
  categoryId: varchar("category_id").references(() => blogCategories.id),
  authorName: text("author_name").default("EasyLeadFlow Team"),
  authorImage: text("author_image"),
  authorBio: text("author_bio"),
  status: text("status").default("draft"), // draft, published, archived
  isFeatured: boolean("is_featured").default(false),
  tags: text("tags").array(),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  metaKeywords: text("meta_keywords"),
  readTime: integer("read_time").default(5),
  viewCount: integer("view_count").default(0),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Glossary Terms
export const glossaryTerms = pgTable("glossary_terms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  term: text("term").notNull().unique(),
  slug: text("slug").notNull().unique(),
  definition: text("definition").notNull(),
  category: text("category"), // lead-generation, sales, marketing, crm
  relatedTerms: text("related_terms").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Case Studies
export const caseStudies = pgTable("case_studies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  companyName: text("company_name").notNull(),
  companyLogo: text("company_logo"),
  industry: text("industry"),
  challenge: text("challenge").notNull(),
  solution: text("solution").notNull(),
  results: text("results").notNull(),
  testimonial: text("testimonial"),
  testimonialAuthor: text("testimonial_author"),
  testimonialRole: text("testimonial_role"),
  metrics: jsonb("metrics"), // { leadsGenerated: 500, timeSaved: "40%", roi: "320%" }
  coverImage: text("cover_image"),
  status: text("status").default("draft"),
  isFeatured: boolean("is_featured").default(false),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Resources (downloadables, guides, templates)
export const resources = pgTable("resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  type: text("type").notNull(), // guide, template, checklist, ebook, infographic
  category: text("category"), // lead-generation, sales, email-marketing
  fileUrl: text("file_url"),
  coverImage: text("cover_image"),
  downloadCount: integer("download_count").default(0),
  isGated: boolean("is_gated").default(false), // requires email to download
  status: text("status").default("draft"),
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

export const usersRelations = relations(users, ({ many, one }) => ({
  apiServiceSettings: many(apiServiceSettings),
  sessions: many(userSessions),
  creditUsage: many(creditUsage),
  creditTransactions: many(creditTransactions),
  billingHistory: many(billingHistory),
  preferences: one(userPreferences, {
    fields: [users.id],
    references: [userPreferences.userId],
  }),
}));

export const creditUsageRelations = relations(creditUsage, ({ one }) => ({
  user: one(users, {
    fields: [creditUsage.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [creditUsage.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [creditUsage.contactId],
    references: [contacts.id],
  }),
}));

export const subscriptionPlansRelations = relations(subscriptionPlans, ({ many }) => ({
  billingHistory: many(billingHistory),
}));

export const billingHistoryRelations = relations(billingHistory, ({ one }) => ({
  user: one(users, {
    fields: [billingHistory.userId],
    references: [users.id],
  }),
  subscriptionPlan: one(subscriptionPlans, {
    fields: [billingHistory.subscriptionPlanId],
    references: [subscriptionPlans.id],
  }),
}));

export const creditTransactionsRelations = relations(creditTransactions, ({ one }) => ({
  user: one(users, {
    fields: [creditTransactions.userId],
    references: [users.id],
  }),
}));

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id],
  }),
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

export const leadFinderConfigRelations = relations(leadFinderConfig, ({ one }) => ({
  user: one(users, {
    fields: [leadFinderConfig.userId],
    references: [users.id],
  }),
}));

export const companyAnalysisRelations = relations(companyAnalysis, ({ one }) => ({
  company: one(companies, {
    fields: [companyAnalysis.companyId],
    references: [companies.id],
  }),
  user: one(users, {
    fields: [companyAnalysis.userId],
    references: [users.id],
  }),
}));

export const leadRecommendationsRelations = relations(leadRecommendations, ({ one }) => ({
  user: one(users, {
    fields: [leadRecommendations.userId],
    references: [users.id],
  }),
  sourceCompany: one(companies, {
    fields: [leadRecommendations.sourceCompanyId],
    references: [companies.id],
  }),
  acceptedAsCompany: one(companies, {
    fields: [leadRecommendations.acceptedAsCompanyId],
    references: [companies.id],
  }),
}));

// Blog relations
export const blogCategoriesRelations = relations(blogCategories, ({ many }) => ({
  posts: many(blogPosts),
}));

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
  category: one(blogCategories, {
    fields: [blogPosts.categoryId],
    references: [blogCategories.id],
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

export const insertCreditUsageSchema = createInsertSchema(creditUsage).omit({
  id: true,
  createdAt: true,
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBillingHistorySchema = createInsertSchema(billingHistory).omit({
  id: true,
  createdAt: true,
});

export const insertCreditTransactionSchema = createInsertSchema(creditTransactions).omit({
  id: true,
  createdAt: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadFinderConfigSchema = createInsertSchema(leadFinderConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCompanyAnalysisSchema = createInsertSchema(companyAnalysis).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  analysisDate: true,
});

export const insertLeadRecommendationSchema = createInsertSchema(leadRecommendations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLinkedinSearchHistorySchema = createInsertSchema(linkedinSearchHistory).omit({
  id: true,
  createdAt: true,
});

export const insertEmailDiscoveryHistorySchema = createInsertSchema(emailDiscoveryHistory).omit({
  id: true,
  createdAt: true,
});

// Blog insert schemas
export const insertBlogCategorySchema = createInsertSchema(blogCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBlogPostSchema = createInsertSchema(blogPosts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  viewCount: true,
});

export const insertGlossaryTermSchema = createInsertSchema(glossaryTerms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCaseStudySchema = createInsertSchema(caseStudies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertResourceSchema = createInsertSchema(resources).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  downloadCount: true,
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

export type CreditUsage = typeof creditUsage.$inferSelect;
export type InsertCreditUsage = z.infer<typeof insertCreditUsageSchema>;

export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;

export type BillingHistory = typeof billingHistory.$inferSelect;
export type InsertBillingHistory = z.infer<typeof insertBillingHistorySchema>;

export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type InsertCreditTransaction = z.infer<typeof insertCreditTransactionSchema>;

export type UserPreferences = typeof userPreferences.$inferSelect;
export type VisitorAnalytics = typeof visitorAnalytics.$inferSelect;
export type InsertVisitorAnalytics = typeof visitorAnalytics.$inferInsert;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;

export type LeadFinderConfig = typeof leadFinderConfig.$inferSelect;
export type InsertLeadFinderConfig = z.infer<typeof insertLeadFinderConfigSchema>;

export type CompanyAnalysis = typeof companyAnalysis.$inferSelect;
export type InsertCompanyAnalysis = z.infer<typeof insertCompanyAnalysisSchema>;

export type LeadRecommendation = typeof leadRecommendations.$inferSelect;
export type InsertLeadRecommendation = z.infer<typeof insertLeadRecommendationSchema>;

export type LinkedinSearchHistory = typeof linkedinSearchHistory.$inferSelect;
export type InsertLinkedinSearchHistory = z.infer<typeof insertLinkedinSearchHistorySchema>;

export type EmailDiscoveryHistory = typeof emailDiscoveryHistory.$inferSelect;
export type InsertEmailDiscoveryHistory = z.infer<typeof insertEmailDiscoveryHistorySchema>;

// Blog types
export type BlogCategory = typeof blogCategories.$inferSelect;
export type InsertBlogCategory = z.infer<typeof insertBlogCategorySchema>;

export type BlogPost = typeof blogPosts.$inferSelect;
export type InsertBlogPost = z.infer<typeof insertBlogPostSchema>;

export type GlossaryTerm = typeof glossaryTerms.$inferSelect;
export type InsertGlossaryTerm = z.infer<typeof insertGlossaryTermSchema>;

export type CaseStudy = typeof caseStudies.$inferSelect;
export type InsertCaseStudy = z.infer<typeof insertCaseStudySchema>;

export type Resource = typeof resources.$inferSelect;
export type InsertResource = z.infer<typeof insertResourceSchema>;

export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
