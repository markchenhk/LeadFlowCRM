import { 
  users, companies, contacts, crawlSessions, apiServiceSettings, globalApiSettings,
  creditUsage, creditTransactions, subscriptionPlans, billingHistory, userPreferences,
  visitorAnalytics, leadFinderConfig, companyAnalysis, leadRecommendations, linkedinSearchHistory,
  emailDiscoveryHistory, blogCategories, blogPosts, glossaryTerms, caseStudies, resources,
  type User, type InsertUser,
  type Company, type InsertCompany,
  type Contact, type InsertContact,
  type CrawlSession, type InsertCrawlSession,
  type ApiServiceSettings, type InsertApiServiceSettings,
  type GlobalApiSettings, type InsertGlobalApiSettings,
  type CreditUsage, type InsertCreditUsage,
  type CreditTransaction, type InsertCreditTransaction,
  type SubscriptionPlan, type InsertSubscriptionPlan,
  type BillingHistory, type InsertBillingHistory,
  type UserPreferences, type InsertUserPreferences,
  type VisitorAnalytics, type InsertVisitorAnalytics,
  type LeadFinderConfig, type InsertLeadFinderConfig,
  type CompanyAnalysis, type InsertCompanyAnalysis,
  type LeadRecommendation, type InsertLeadRecommendation,
  type LinkedinSearchHistory, type InsertLinkedinSearchHistory,
  type EmailDiscoveryHistory, type InsertEmailDiscoveryHistory,
  type BlogCategory, type InsertBlogCategory,
  type BlogPost, type InsertBlogPost,
  type GlossaryTerm, type InsertGlossaryTerm,
  type CaseStudy, type InsertCaseStudy,
  type Resource, type InsertResource
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, like, and, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // User methods
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;

  // Company methods
  getCompanies(): Promise<Company[]>;
  getCompaniesByUser(userId: string): Promise<Company[]>;
  getCompany(id: string): Promise<Company | undefined>;
  getCompanyByDomain(domain: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, updates: Partial<Company>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;

  // Contact methods
  getContacts(): Promise<(Contact & { company: Company })[]>;
  getContactsByUser(userId: string): Promise<(Contact & { company: Company })[]>;
  getContactsByCompany(companyId: string): Promise<Contact[]>;
  getContactsByCompanyAndUser(companyId: string, userId: string): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  createContacts(contacts: InsertContact[]): Promise<Contact[]>;
  updateContact(id: string, updates: Partial<Contact>): Promise<Contact>;
  deleteContact(id: string): Promise<void>;
  searchContacts(query: string): Promise<(Contact & { company: Company })[]>;
  searchContactsByUser(userId: string, query: string): Promise<(Contact & { company: Company })[]>;

  // Crawl session methods
  getCrawlSessions(): Promise<(CrawlSession & { company: Company })[]>;
  getCrawlSession(id: string): Promise<CrawlSession | undefined>;
  createCrawlSession(session: InsertCrawlSession): Promise<CrawlSession>;
  updateCrawlSession(id: string, updates: Partial<CrawlSession>): Promise<CrawlSession>;
  deleteCrawlSessionsByCompany(companyId: string): Promise<void>;

  // API Service Settings methods
  getApiServiceSettings(userId: string): Promise<ApiServiceSettings[]>;
  getApiServiceSetting(userId: string, serviceName: string): Promise<ApiServiceSettings | undefined>;
  createApiServiceSetting(setting: InsertApiServiceSettings): Promise<ApiServiceSettings>;
  updateApiServiceSetting(id: string, updates: Partial<ApiServiceSettings>): Promise<ApiServiceSettings>;
  deleteApiServiceSetting(id: string): Promise<void>;

  // Global API Settings methods (Admin only)
  getGlobalApiSettings(): Promise<GlobalApiSettings[]>;
  getGlobalApiSetting(serviceName: string): Promise<GlobalApiSettings | undefined>;
  createGlobalApiSetting(setting: InsertGlobalApiSettings): Promise<GlobalApiSettings>;
  updateGlobalApiSetting(id: string, updates: Partial<GlobalApiSettings>): Promise<GlobalApiSettings>;
  deleteGlobalApiSetting(id: string): Promise<void>;
  getAdminApiServiceSettings(): Promise<ApiServiceSettings[]>;

  // Credit system methods
  getUserCredits(userId: string): Promise<number>;
  hasEnoughCredits(userId: string, requiredCredits: number): Promise<boolean>;
  consumeCredits(userId: string, amount: number, actionType: string, description: string, companyId?: string, contactId?: string): Promise<void>;
  addCredits(userId: string, amount: number, type: string, description: string, referenceId?: string, referenceType?: string): Promise<void>;
  getCreditUsage(userId: string, limit?: number): Promise<(CreditUsage & { company?: Company; contact?: Contact })[]>;
  getCreditTransactions(userId: string, limit?: number): Promise<CreditTransaction[]>;
  getDailyCreditUsage(userId: string, days?: number): Promise<{ date: string; credits: number }[]>;

  // Subscription methods
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getUserSubscription(userId: string): Promise<{ user: User; plan?: SubscriptionPlan }>;
  updateUserSubscription(userId: string, updates: Partial<User>): Promise<User>;
  
  // Billing methods
  getBillingHistory(userId: string): Promise<(BillingHistory & { subscriptionPlan?: SubscriptionPlan })[]>;
  createBillingRecord(billing: InsertBillingHistory): Promise<BillingHistory>;
  
  // User preferences
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  createOrUpdateUserPreferences(userId: string, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences>;

  // Admin methods for subscription plan management
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  updateSubscriptionPlan(id: string, updates: Partial<SubscriptionPlan>): Promise<SubscriptionPlan>;
  deleteSubscriptionPlan(id: string): Promise<void>;
  getSubscriptionPlanById(id: string): Promise<SubscriptionPlan | undefined>;
  
  // Enhanced user management methods
  getUsersWithSubscriptionInfo(): Promise<(User & { subscriptionPlan?: SubscriptionPlan; creditBalance: number })[]>;
  resetUserPassword(userId: string, newPassword: string): Promise<void>;
  updateUserStatus(userId: string, isActive: boolean): Promise<User>;
  getUserActivityStats(userId: string): Promise<{ lastLogin?: Date; totalLogins: number; creditsUsed: number }>;

  // Analytics methods
  getStats(userId?: string): Promise<{
    totalContacts: number;
    totalCompanies: number;
    activeLeads: number;
    successRate: number;
  }>;

  // Visitor analytics methods
  trackVisitorAnalytics(data: InsertVisitorAnalytics): Promise<void>;
  getVisitorAnalytics(days?: number): Promise<{
    totalVisitors: number;
    uniqueVisitors: number;
    pageViews: number;
    topPages: Array<{ path: string; views: number }>;
    deviceStats: Array<{ device: string; count: number }>;
    browserStats: Array<{ browser: string; count: number }>;
    dailyStats: Array<{ date: string; visitors: number; pageViews: number }>;
  }>;

  // Lead Finder configuration methods
  getLeadFinderConfig(userId: string): Promise<LeadFinderConfig | undefined>;
  createOrUpdateLeadFinderConfig(userId: string, config: Partial<InsertLeadFinderConfig>): Promise<LeadFinderConfig>;
  
  // Company Analysis methods
  getCompanyAnalysis(companyId: string): Promise<CompanyAnalysis | undefined>;
  getCompanyAnalysesByUser(userId: string): Promise<(CompanyAnalysis & { company: Company })[]>;
  createCompanyAnalysis(analysis: InsertCompanyAnalysis): Promise<CompanyAnalysis>;
  updateCompanyAnalysis(id: string, updates: Partial<CompanyAnalysis>): Promise<CompanyAnalysis>;
  
  // Lead Recommendation methods
  getLeadRecommendations(userId: string, status?: string): Promise<(LeadRecommendation & { company?: Company })[]>;
  getLeadRecommendation(id: string): Promise<LeadRecommendation | undefined>;
  createLeadRecommendations(recommendations: InsertLeadRecommendation[]): Promise<LeadRecommendation[]>;
  updateLeadRecommendation(id: string, updates: Partial<LeadRecommendation>): Promise<LeadRecommendation>;
  deleteLeadRecommendation(id: string): Promise<void>;

  // LinkedIn Search History methods
  getLinkedinSearchHistory(userId: string, limit?: number): Promise<LinkedinSearchHistory[]>;
  createLinkedinSearchHistory(history: InsertLinkedinSearchHistory): Promise<LinkedinSearchHistory>;
  deleteLinkedinSearchHistory(id: string): Promise<void>;

  // Email Discovery History methods
  getEmailDiscoveryHistory(userId: string, limit?: number): Promise<EmailDiscoveryHistory[]>;
  createEmailDiscoveryHistory(history: InsertEmailDiscoveryHistory): Promise<EmailDiscoveryHistory>;
  deleteEmailDiscoveryHistory(id: string): Promise<void>;

  // Blog Category methods
  getBlogCategories(): Promise<BlogCategory[]>;
  getBlogCategory(id: string): Promise<BlogCategory | undefined>;
  getBlogCategoryBySlug(slug: string): Promise<BlogCategory | undefined>;
  createBlogCategory(category: InsertBlogCategory): Promise<BlogCategory>;
  updateBlogCategory(id: string, updates: Partial<BlogCategory>): Promise<BlogCategory>;
  deleteBlogCategory(id: string): Promise<void>;

  // Blog Post methods
  getBlogPosts(status?: string): Promise<(BlogPost & { category?: BlogCategory })[]>;
  getBlogPostsByCategory(categoryId: string): Promise<BlogPost[]>;
  getBlogPost(id: string): Promise<(BlogPost & { category?: BlogCategory }) | undefined>;
  getBlogPostBySlug(slug: string): Promise<(BlogPost & { category?: BlogCategory }) | undefined>;
  getFeaturedBlogPosts(limit?: number): Promise<(BlogPost & { category?: BlogCategory })[]>;
  createBlogPost(post: InsertBlogPost): Promise<BlogPost>;
  updateBlogPost(id: string, updates: Partial<BlogPost>): Promise<BlogPost>;
  deleteBlogPost(id: string): Promise<void>;
  incrementBlogPostViews(id: string): Promise<void>;

  // Glossary Term methods
  getGlossaryTerms(category?: string): Promise<GlossaryTerm[]>;
  getGlossaryTerm(id: string): Promise<GlossaryTerm | undefined>;
  getGlossaryTermBySlug(slug: string): Promise<GlossaryTerm | undefined>;
  createGlossaryTerm(term: InsertGlossaryTerm): Promise<GlossaryTerm>;
  updateGlossaryTerm(id: string, updates: Partial<GlossaryTerm>): Promise<GlossaryTerm>;
  deleteGlossaryTerm(id: string): Promise<void>;

  // Case Study methods
  getCaseStudies(status?: string): Promise<CaseStudy[]>;
  getCaseStudy(id: string): Promise<CaseStudy | undefined>;
  getCaseStudyBySlug(slug: string): Promise<CaseStudy | undefined>;
  getFeaturedCaseStudies(limit?: number): Promise<CaseStudy[]>;
  createCaseStudy(caseStudy: InsertCaseStudy): Promise<CaseStudy>;
  updateCaseStudy(id: string, updates: Partial<CaseStudy>): Promise<CaseStudy>;
  deleteCaseStudy(id: string): Promise<void>;

  // Resource methods
  getResources(type?: string, category?: string): Promise<Resource[]>;
  getResource(id: string): Promise<Resource | undefined>;
  getResourceBySlug(slug: string): Promise<Resource | undefined>;
  createResource(resource: InsertResource): Promise<Resource>;
  updateResource(id: string, updates: Partial<Resource>): Promise<Resource>;
  deleteResource(id: string): Promise<void>;
  incrementResourceDownloads(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Company methods
  async getCompanies(): Promise<Company[]> {
    return await db.select().from(companies).orderBy(desc(companies.updatedAt));
  }

  async getCompaniesByUser(userId: string): Promise<Company[]> {
    return await db.select().from(companies).where(eq(companies.userId, userId)).orderBy(desc(companies.updatedAt));
  }

  async getCompany(id: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company || undefined;
  }

  async getCompanyByDomain(domain: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.domain, domain));
    return company || undefined;
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const [company] = await db.insert(companies).values(insertCompany).returning();
    return company;
  }

  async updateCompany(id: string, updates: Partial<Company>): Promise<Company> {
    const [company] = await db
      .update(companies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(companies.id, id))
      .returning();
    return company;
  }

  async deleteCompany(id: string): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  // Contact methods
  async getContacts(): Promise<(Contact & { company: Company })[]> {
    return await db
      .select()
      .from(contacts)
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .orderBy(desc(contacts.updatedAt))
      .then(rows => rows.map(row => ({
        ...row.contacts,
        company: row.companies!
      })));
  }

  async getContactsByUser(userId: string): Promise<(Contact & { company: Company })[]> {
    return await db
      .select()
      .from(contacts)
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .where(eq(companies.userId, userId))
      .orderBy(desc(contacts.updatedAt))
      .then(rows => rows.map(row => ({
        ...row.contacts,
        company: row.companies!
      })));
  }

  async getContactsByCompany(companyId: string): Promise<Contact[]> {
    return await db.select().from(contacts).where(eq(contacts.companyId, companyId));
  }

  async getContactsByCompanyAndUser(companyId: string, userId: string): Promise<Contact[]> {
    return await db
      .select()
      .from(contacts)
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .where(and(eq(contacts.companyId, companyId), eq(companies.userId, userId)))
      .then(rows => rows.map(row => row.contacts));
  }

  async getContact(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact || undefined;
  }

  async createContact(insertContact: InsertContact): Promise<Contact> {
    const [contact] = await db.insert(contacts).values(insertContact).returning();
    
    // Update company contact count
    await db
      .update(companies)
      .set({ 
        contactCount: sql`${companies.contactCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(companies.id, insertContact.companyId));
    
    return contact;
  }

  async createContacts(insertContacts: InsertContact[]): Promise<Contact[]> {
    if (insertContacts.length === 0) return [];
    
    const createdContacts = await db.insert(contacts).values(insertContacts).returning();
    
    // Update company contact counts
    const companyUpdates = insertContacts.reduce((acc, contact) => {
      acc[contact.companyId] = (acc[contact.companyId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    for (const [companyId, count] of Object.entries(companyUpdates)) {
      await db
        .update(companies)
        .set({ 
          contactCount: sql`${companies.contactCount} + ${count}`,
          updatedAt: new Date()
        })
        .where(eq(companies.id, companyId));
    }
    
    return createdContacts;
  }

  async updateContact(id: string, updates: Partial<Contact>): Promise<Contact> {
    const [contact] = await db
      .update(contacts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    return contact;
  }

  async deleteContact(id: string): Promise<void> {
    const contact = await this.getContact(id);
    if (contact) {
      await db.delete(contacts).where(eq(contacts.id, id));
      
      // Update company contact count
      await db
        .update(companies)
        .set({ 
          contactCount: sql`${companies.contactCount} - 1`,
          updatedAt: new Date()
        })
        .where(eq(companies.id, contact.companyId));
    }
  }

  async searchContacts(query: string): Promise<(Contact & { company: Company })[]> {
    return await db
      .select()
      .from(contacts)
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .where(
        and(
          sql`(
            ${contacts.name} ILIKE ${`%${query}%`} OR 
            ${contacts.email} ILIKE ${`%${query}%`} OR
            ${contacts.title} ILIKE ${`%${query}%`} OR
            ${companies.name} ILIKE ${`%${query}%`}
          )`
        )
      )
      .orderBy(desc(contacts.updatedAt))
      .then(rows => rows.map(row => ({
        ...row.contacts,
        company: row.companies!
      })));
  }

  async searchContactsByUser(userId: string, query: string): Promise<(Contact & { company: Company })[]> {
    return await db
      .select()
      .from(contacts)
      .leftJoin(companies, eq(contacts.companyId, companies.id))
      .where(
        and(
          eq(companies.userId, userId),
          sql`(
            ${contacts.name} ILIKE ${`%${query}%`} OR 
            ${contacts.email} ILIKE ${`%${query}%`} OR
            ${contacts.title} ILIKE ${`%${query}%`} OR
            ${companies.name} ILIKE ${`%${query}%`}
          )`
        )
      )
      .orderBy(desc(contacts.updatedAt))
      .then(rows => rows.map(row => ({
        ...row.contacts,
        company: row.companies!
      })));
  }

  // Crawl session methods
  async getCrawlSessions(): Promise<(CrawlSession & { company: Company })[]> {
    return await db
      .select()
      .from(crawlSessions)
      .leftJoin(companies, eq(crawlSessions.companyId, companies.id))
      .orderBy(desc(crawlSessions.startedAt))
      .then(rows => rows.map(row => ({
        ...row.crawl_sessions,
        company: row.companies!
      })));
  }

  async getCrawlSession(id: string): Promise<CrawlSession | undefined> {
    const [session] = await db.select().from(crawlSessions).where(eq(crawlSessions.id, id));
    return session || undefined;
  }

  async createCrawlSession(insertSession: InsertCrawlSession): Promise<CrawlSession> {
    const [session] = await db.insert(crawlSessions).values(insertSession).returning();
    return session;
  }

  async updateCrawlSession(id: string, updates: Partial<CrawlSession>): Promise<CrawlSession> {
    const [session] = await db
      .update(crawlSessions)
      .set(updates)
      .where(eq(crawlSessions.id, id))
      .returning();
    return session;
  }

  async deleteCrawlSessionsByCompany(companyId: string): Promise<void> {
    await db.delete(crawlSessions).where(eq(crawlSessions.companyId, companyId));
  }

  // API Service Settings methods
  async getApiServiceSettings(userId: string): Promise<ApiServiceSettings[]> {
    return await db.select().from(apiServiceSettings).where(eq(apiServiceSettings.userId, userId));
  }

  async getApiServiceSetting(userId: string, serviceName: string): Promise<ApiServiceSettings | undefined> {
    const [setting] = await db
      .select()
      .from(apiServiceSettings)
      .where(and(eq(apiServiceSettings.userId, userId), eq(apiServiceSettings.serviceName, serviceName)));
    return setting || undefined;
  }

  async createApiServiceSetting(insertSetting: InsertApiServiceSettings): Promise<ApiServiceSettings> {
    const [setting] = await db.insert(apiServiceSettings).values(insertSetting).returning();
    return setting;
  }

  async updateApiServiceSetting(id: string, updates: Partial<ApiServiceSettings>): Promise<ApiServiceSettings> {
    const [setting] = await db
      .update(apiServiceSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(apiServiceSettings.id, id))
      .returning();
    return setting;
  }

  async deleteApiServiceSetting(id: string): Promise<void> {
    await db.delete(apiServiceSettings).where(eq(apiServiceSettings.id, id));
  }

  // Global API Settings methods (Admin only)
  async getGlobalApiSettings(): Promise<GlobalApiSettings[]> {
    return await db.select().from(globalApiSettings).orderBy(desc(globalApiSettings.serviceName));
  }

  async getGlobalApiSetting(serviceName: string): Promise<GlobalApiSettings | undefined> {
    const [setting] = await db.select().from(globalApiSettings).where(eq(globalApiSettings.serviceName, serviceName));
    return setting || undefined;
  }

  async createGlobalApiSetting(setting: InsertGlobalApiSettings): Promise<GlobalApiSettings> {
    const [newSetting] = await db.insert(globalApiSettings).values(setting).returning();
    return newSetting;
  }

  async updateGlobalApiSetting(id: string, updates: Partial<GlobalApiSettings>): Promise<GlobalApiSettings> {
    const [setting] = await db
      .update(globalApiSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(globalApiSettings.id, id))
      .returning();
    return setting;
  }

  async deleteGlobalApiSetting(id: string): Promise<void> {
    await db.delete(globalApiSettings).where(eq(globalApiSettings.id, id));
  }

  // Get admin API service settings for use by all users
  async getAdminApiServiceSettings(): Promise<ApiServiceSettings[]> {
    // Find an admin user and get their API service settings
    const [adminUser] = await db.select().from(users).where(eq(users.role, 'admin')).limit(1);
    if (!adminUser) {
      return []; // No admin user found, return empty
    }
    return await this.getApiServiceSettings(adminUser.id);
  }

  // Analytics methods
  async getStats(userId?: string): Promise<{
    totalContacts: number;
    totalCompanies: number;
    activeLeads: number;
    successRate: number;
  }> {
    try {
      // Get basic counts filtered by user
      let allContacts;
      if (userId) {
        // For user-specific stats, join contacts with companies to filter by userId
        const userContacts = await db
          .select({ contact: contacts })
          .from(contacts)
          .innerJoin(companies, eq(contacts.companyId, companies.id))
          .where(eq(companies.userId, userId));
        allContacts = userContacts.map(row => row.contact);
      } else {
        allContacts = await db.select().from(contacts);
      }
      
      const allCompanies = userId 
        ? await db.select().from(companies).where(eq(companies.userId, userId))
        : await db.select().from(companies);
      
      const totalContacts = allContacts.length;
      const totalCompanies = allCompanies.length;
      
      // Calculate active leads (discovered or contacted status)
      const activeLeads = allContacts.filter(contact => 
        contact.status === 'discovered' || contact.status === 'contacted'
      ).length;
      
      // Calculate success rate
      const contactedContacts = allContacts.filter(contact => 
        contact.status === 'contacted' || contact.status === 'responded' || contact.status === 'qualified'
      );
      const respondedContacts = allContacts.filter(contact => 
        contact.status === 'responded'
      );
      
      const successRate = contactedContacts.length > 0 
        ? Math.round((respondedContacts.length / contactedContacts.length) * 100)
        : 0;

      return {
        totalContacts,
        totalCompanies,
        activeLeads,
        successRate,
      };
    } catch (error) {
      console.error('Error getting stats:', error);
      return {
        totalContacts: 0,
        totalCompanies: 0,
        activeLeads: 0,
        successRate: 0,
      };
    }
  }

  // Credit system methods
  async getUserCredits(userId: string): Promise<number> {
    const [user] = await db.select({ credits: users.credits, role: users.role }).from(users).where(eq(users.id, userId));
    // Admin users effectively have unlimited credits
    if (user?.role === 'admin') {
      return 999999; // Display a high number for UI purposes
    }
    return user?.credits || 0;
  }

  async hasEnoughCredits(userId: string, requiredCredits: number): Promise<boolean> {
    // Admin users have unlimited credits
    const user = await this.getUser(userId);
    if (user?.role === 'admin') {
      return true;
    }
    
    const currentCredits = await this.getUserCredits(userId);
    return currentCredits >= requiredCredits;
  }

  async consumeCredits(userId: string, amount: number, actionType: string, description: string, companyId?: string, contactId?: string): Promise<void> {
    // Admin users don't consume credits but we still track their usage for analytics
    const user = await this.getUser(userId);
    const isAdmin = user?.role === 'admin';
    
    if (!isAdmin) {
      const currentCredits = await this.getUserCredits(userId);
      const newBalance = currentCredits - amount;

      if (newBalance < 0) {
        throw new Error('Insufficient credits');
      }

      // Update user credits (only for non-admin users)
      await db.update(users).set({ credits: newBalance }).where(eq(users.id, userId));

      // Log credit usage
      await db.insert(creditUsage).values({
        userId,
        actionType,
        creditsUsed: amount,
        companyId,
        contactId,
        description,
      });

      // Log transaction
      await db.insert(creditTransactions).values({
        userId,
        type: 'usage',
        amount: -amount,
        balance: newBalance,
        description,
        referenceType: 'usage'
      });
    } else {
      // For admin users, only record usage for analytics (no credit deduction)
      await db.insert(creditUsage).values({
        userId,
        actionType,
        creditsUsed: amount,
        companyId,
        contactId,
        description,
      });
    }
  }

  async addCredits(userId: string, amount: number, type: string, description: string, referenceId?: string, referenceType?: string): Promise<void> {
    const currentCredits = await this.getUserCredits(userId);
    const newBalance = currentCredits + amount;

    // Update user credits
    await db.update(users).set({ credits: newBalance }).where(eq(users.id, userId));

    // Log transaction
    await db.insert(creditTransactions).values({
      userId,
      type,
      amount,
      balance: newBalance,
      description,
      referenceId,
      referenceType
    });
  }

  async getCreditUsage(userId: string, limit: number = 100): Promise<(CreditUsage & { company?: Company; contact?: Contact })[]> {
    const usage = await db
      .select({
        creditUsage,
        company: companies,
        contact: contacts,
      })
      .from(creditUsage)
      .leftJoin(companies, eq(creditUsage.companyId, companies.id))
      .leftJoin(contacts, eq(creditUsage.contactId, contacts.id))
      .where(eq(creditUsage.userId, userId))
      .orderBy(desc(creditUsage.createdAt))
      .limit(limit);

    return usage.map(row => ({
      ...row.creditUsage,
      company: row.company || undefined,
      contact: row.contact || undefined,
    }));
  }

  async getCreditTransactions(userId: string, limit: number = 100): Promise<CreditTransaction[]> {
    return await db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.userId, userId))
      .orderBy(desc(creditTransactions.createdAt))
      .limit(limit);
  }

  async getDailyCreditUsage(userId: string, days: number = 30): Promise<{ date: string; credits: number }[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const usage = await db
      .select({
        date: sql<string>`DATE(${creditUsage.createdAt})`,
        credits: sql<number>`SUM(${creditUsage.creditsUsed})`
      })
      .from(creditUsage)
      .where(
        and(
          eq(creditUsage.userId, userId),
          sql`${creditUsage.createdAt} >= ${startDate}`,
          sql`${creditUsage.createdAt} <= ${endDate}`
        )
      )
      .groupBy(sql`DATE(${creditUsage.createdAt})`)
      .orderBy(sql`DATE(${creditUsage.createdAt})`);

    return usage;
  }

  // Subscription methods
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true)).orderBy(subscriptionPlans.sortOrder);
  }

  async getUserSubscription(userId: string): Promise<{ user: User; plan?: SubscriptionPlan }> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) throw new Error('User not found');

    let plan: SubscriptionPlan | undefined;
    if (user.subscriptionPlan && user.subscriptionPlan !== 'free') {
      const [foundPlan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.name, user.subscriptionPlan));
      plan = foundPlan;
    }

    return { user, plan };
  }

  async updateUserSubscription(userId: string, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Billing methods
  async getBillingHistory(userId: string): Promise<(BillingHistory & { subscriptionPlan?: SubscriptionPlan })[]> {
    const billing = await db
      .select({
        billingHistory,
        subscriptionPlan: subscriptionPlans,
      })
      .from(billingHistory)
      .leftJoin(subscriptionPlans, eq(billingHistory.subscriptionPlanId, subscriptionPlans.id))
      .where(eq(billingHistory.userId, userId))
      .orderBy(desc(billingHistory.billingDate));

    return billing.map(row => ({
      ...row.billingHistory,
      subscriptionPlan: row.subscriptionPlan || undefined,
    }));
  }

  async createBillingRecord(billing: InsertBillingHistory): Promise<BillingHistory> {
    const [record] = await db.insert(billingHistory).values(billing).returning();
    return record;
  }


  // User preferences
  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
    return prefs || undefined;
  }

  async createOrUpdateUserPreferences(userId: string, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences> {
    const existing = await this.getUserPreferences(userId);
    
    if (existing) {
      const [updated] = await db
        .update(userPreferences)
        .set({ ...preferences, updatedAt: new Date() })
        .where(eq(userPreferences.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userPreferences)
        .values({ userId, ...preferences })
        .returning();
      return created;
    }
  }

  // Admin methods for subscription plan management
  async createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const [created] = await db.insert(subscriptionPlans).values(plan).returning();
    return created;
  }

  async updateSubscriptionPlan(id: string, updates: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const [updated] = await db
      .update(subscriptionPlans)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(subscriptionPlans.id, id))
      .returning();
    return updated;
  }

  async deleteSubscriptionPlan(id: string): Promise<void> {
    await db.delete(subscriptionPlans).where(eq(subscriptionPlans.id, id));
  }

  async getSubscriptionPlanById(id: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, id));
    return plan || undefined;
  }

  // Enhanced user management methods
  async getUsersWithSubscriptionInfo(): Promise<(User & { subscriptionPlan?: SubscriptionPlan; creditBalance: number })[]> {
    const usersWithInfo = await db
      .select({
        user: users,
        subscriptionPlan: subscriptionPlans,
      })
      .from(users)
      .leftJoin(subscriptionPlans, eq(users.subscriptionPlan, subscriptionPlans.name))
      .orderBy(desc(users.createdAt));

    const result = [];
    for (const row of usersWithInfo) {
      const creditBalance = await this.getUserCredits(row.user.id);
      result.push({
        ...row.user,
        subscriptionPlan: row.subscriptionPlan || undefined,
        creditBalance,
      });
    }
    return result;
  }

  async resetUserPassword(userId: string, newPassword: string): Promise<void> {
    const bcrypt = await import('bcrypt');
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await db
      .update(users)
      .set({ 
        password: hashedPassword,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async updateUserStatus(userId: string, isActive: boolean): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ 
        isActive,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async getUserActivityStats(userId: string): Promise<{ lastLogin?: Date; totalLogins: number; creditsUsed: number }> {
    // Get user's last login
    const [user] = await db.select({ lastLogin: users.lastLoginAt }).from(users).where(eq(users.id, userId));
    
    // Get total credits used from credit usage table
    const creditsUsedResult = await db
      .select({ total: sql`SUM(${creditUsage.creditsUsed})` })
      .from(creditUsage)
      .where(eq(creditUsage.userId, userId));
    
    const totalCreditsUsed = Number(creditsUsedResult[0]?.total || 0);
    
    return {
      lastLogin: user?.lastLogin || undefined,
      totalLogins: 0, // Would need a login tracking table for accurate count
      creditsUsed: totalCreditsUsed,
    };
  }

  // Visitor analytics methods
  async trackVisitorAnalytics(data: InsertVisitorAnalytics): Promise<void> {
    await db.insert(visitorAnalytics).values(data);
  }

  async getVisitorAnalytics(days = 30): Promise<{
    totalVisitors: number;
    uniqueVisitors: number;
    pageViews: number;
    topPages: Array<{ path: string; views: number }>;
    deviceStats: Array<{ device: string; count: number }>;
    browserStats: Array<{ browser: string; count: number }>;
    dailyStats: Array<{ date: string; visitors: number; pageViews: number }>;
  }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Total page views
    const pageViewsResult = await db
      .select({ count: sql`COUNT(*)` })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate}`)
      .then(rows => Number(rows[0]?.count || 0));

    // Unique visitors (based on IP + User Agent combination)
    const uniqueVisitorsResult = await db
      .select({ count: sql`COUNT(DISTINCT CONCAT(${visitorAnalytics.ipAddress}, ${visitorAnalytics.userAgent}))` })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate}`)
      .then(rows => Number(rows[0]?.count || 0));

    // Total visitors (all visits)
    const totalVisitorsResult = await db
      .select({ count: sql`COUNT(*)` })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate} AND ${visitorAnalytics.isBot} = false`)
      .then(rows => Number(rows[0]?.count || 0));

    // Top pages
    const topPages = await db
      .select({
        path: visitorAnalytics.pagePath,
        views: sql`COUNT(*)`
      })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate} AND ${visitorAnalytics.isBot} = false`)
      .groupBy(visitorAnalytics.pagePath)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(10)
      .then(rows => rows.map(row => ({
        path: row.path,
        views: Number(row.views)
      })));

    // Device stats
    const deviceStats = await db
      .select({
        device: visitorAnalytics.device,
        count: sql`COUNT(*)`
      })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate} AND ${visitorAnalytics.isBot} = false`)
      .groupBy(visitorAnalytics.device)
      .orderBy(desc(sql`COUNT(*)`))
      .then(rows => rows.map(row => ({
        device: row.device || 'Unknown',
        count: Number(row.count)
      })));

    // Browser stats
    const browserStats = await db
      .select({
        browser: visitorAnalytics.browser,
        count: sql`COUNT(*)`
      })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate} AND ${visitorAnalytics.isBot} = false`)
      .groupBy(visitorAnalytics.browser)
      .orderBy(desc(sql`COUNT(*)`))
      .then(rows => rows.map(row => ({
        browser: row.browser || 'Unknown',
        count: Number(row.count)
      })));

    // Daily stats
    const dailyStats = await db
      .select({
        date: sql`DATE(${visitorAnalytics.createdAt})`,
        visitors: sql`COUNT(DISTINCT CONCAT(${visitorAnalytics.ipAddress}, ${visitorAnalytics.userAgent}))`,
        pageViews: sql`COUNT(*)`
      })
      .from(visitorAnalytics)
      .where(sql`${visitorAnalytics.createdAt} >= ${startDate} AND ${visitorAnalytics.isBot} = false`)
      .groupBy(sql`DATE(${visitorAnalytics.createdAt})`)
      .orderBy(desc(sql`DATE(${visitorAnalytics.createdAt})`))
      .then(rows => rows.map(row => ({
        date: row.date as string,
        visitors: Number(row.visitors),
        pageViews: Number(row.pageViews)
      })));

    return {
      totalVisitors: totalVisitorsResult,
      uniqueVisitors: uniqueVisitorsResult,
      pageViews: pageViewsResult,
      topPages,
      deviceStats,
      browserStats,
      dailyStats
    };
  }

  // Lead Finder configuration methods
  async getLeadFinderConfig(userId: string): Promise<LeadFinderConfig | undefined> {
    const [config] = await db.select().from(leadFinderConfig).where(eq(leadFinderConfig.userId, userId));
    return config || undefined;
  }

  async createOrUpdateLeadFinderConfig(userId: string, configData: Partial<InsertLeadFinderConfig>): Promise<LeadFinderConfig> {
    const existing = await this.getLeadFinderConfig(userId);
    
    if (existing) {
      const [updated] = await db
        .update(leadFinderConfig)
        .set({ ...configData, updatedAt: new Date() })
        .where(eq(leadFinderConfig.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(leadFinderConfig)
        .values({ userId, ...configData } as InsertLeadFinderConfig)
        .returning();
      return created;
    }
  }

  // Company Analysis methods
  async getCompanyAnalysis(companyId: string): Promise<CompanyAnalysis | undefined> {
    const [analysis] = await db.select().from(companyAnalysis).where(eq(companyAnalysis.companyId, companyId));
    return analysis || undefined;
  }

  async getCompanyAnalysesByUser(userId: string): Promise<(CompanyAnalysis & { company: Company })[]> {
    const results = await db
      .select()
      .from(companyAnalysis)
      .innerJoin(companies, eq(companyAnalysis.companyId, companies.id))
      .where(eq(companyAnalysis.userId, userId))
      .orderBy(desc(companyAnalysis.createdAt));
    
    return results.map(row => ({
      ...row.company_analysis,
      company: row.companies
    }));
  }

  async createCompanyAnalysis(analysis: InsertCompanyAnalysis): Promise<CompanyAnalysis> {
    const [created] = await db.insert(companyAnalysis).values(analysis).returning();
    return created;
  }

  async updateCompanyAnalysis(id: string, updates: Partial<CompanyAnalysis>): Promise<CompanyAnalysis> {
    const [updated] = await db
      .update(companyAnalysis)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(companyAnalysis.id, id))
      .returning();
    return updated;
  }

  // Lead Recommendation methods
  async getLeadRecommendations(userId: string, status?: string): Promise<(LeadRecommendation & { company?: Company })[]> {
    const whereConditions = status 
      ? and(
          eq(leadRecommendations.userId, userId),
          eq(leadRecommendations.status, status)
        )
      : eq(leadRecommendations.userId, userId);

    const results = await db
      .select()
      .from(leadRecommendations)
      .leftJoin(companies, eq(leadRecommendations.acceptedAsCompanyId, companies.id))
      .where(whereConditions)
      .orderBy(desc(leadRecommendations.matchScore));

    return results.map(row => ({
      ...row.lead_recommendations,
      company: row.companies || undefined
    }));
  }

  async getLeadRecommendation(id: string): Promise<LeadRecommendation | undefined> {
    const [recommendation] = await db.select().from(leadRecommendations).where(eq(leadRecommendations.id, id));
    return recommendation || undefined;
  }

  async createLeadRecommendations(recommendations: InsertLeadRecommendation[]): Promise<LeadRecommendation[]> {
    if (recommendations.length === 0) return [];
    return await db.insert(leadRecommendations).values(recommendations).returning();
  }

  async updateLeadRecommendation(id: string, updates: Partial<LeadRecommendation>): Promise<LeadRecommendation> {
    const [updated] = await db
      .update(leadRecommendations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(leadRecommendations.id, id))
      .returning();
    return updated;
  }

  async deleteLeadRecommendation(id: string): Promise<void> {
    await db.delete(leadRecommendations).where(eq(leadRecommendations.id, id));
  }

  async getLinkedinSearchHistory(userId: string, limit: number = 50): Promise<LinkedinSearchHistory[]> {
    const history = await db
      .select()
      .from(linkedinSearchHistory)
      .where(eq(linkedinSearchHistory.userId, userId))
      .orderBy(desc(linkedinSearchHistory.createdAt))
      .limit(limit);
    return history;
  }

  async createLinkedinSearchHistory(history: InsertLinkedinSearchHistory): Promise<LinkedinSearchHistory> {
    const [result] = await db.insert(linkedinSearchHistory).values(history).returning();
    return result;
  }

  async deleteLinkedinSearchHistory(id: string): Promise<void> {
    await db.delete(linkedinSearchHistory).where(eq(linkedinSearchHistory.id, id));
  }

  async getEmailDiscoveryHistory(userId: string, limit: number = 50): Promise<EmailDiscoveryHistory[]> {
    const history = await db
      .select()
      .from(emailDiscoveryHistory)
      .where(eq(emailDiscoveryHistory.userId, userId))
      .orderBy(desc(emailDiscoveryHistory.createdAt))
      .limit(limit);
    return history;
  }

  async createEmailDiscoveryHistory(history: InsertEmailDiscoveryHistory): Promise<EmailDiscoveryHistory> {
    const [result] = await db.insert(emailDiscoveryHistory).values(history).returning();
    return result;
  }

  async deleteEmailDiscoveryHistory(id: string): Promise<void> {
    await db.delete(emailDiscoveryHistory).where(eq(emailDiscoveryHistory.id, id));
  }

  // Blog Category methods
  async getBlogCategories(): Promise<BlogCategory[]> {
    return await db.select().from(blogCategories).orderBy(blogCategories.sortOrder);
  }

  async getBlogCategory(id: string): Promise<BlogCategory | undefined> {
    const [category] = await db.select().from(blogCategories).where(eq(blogCategories.id, id));
    return category || undefined;
  }

  async getBlogCategoryBySlug(slug: string): Promise<BlogCategory | undefined> {
    const [category] = await db.select().from(blogCategories).where(eq(blogCategories.slug, slug));
    return category || undefined;
  }

  async createBlogCategory(category: InsertBlogCategory): Promise<BlogCategory> {
    const [created] = await db.insert(blogCategories).values(category).returning();
    return created;
  }

  async updateBlogCategory(id: string, updates: Partial<BlogCategory>): Promise<BlogCategory> {
    const [updated] = await db
      .update(blogCategories)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(blogCategories.id, id))
      .returning();
    return updated;
  }

  async deleteBlogCategory(id: string): Promise<void> {
    await db.delete(blogCategories).where(eq(blogCategories.id, id));
  }

  // Blog Post methods
  async getBlogPosts(status?: string): Promise<(BlogPost & { category?: BlogCategory })[]> {
    const whereCondition = status ? eq(blogPosts.status, status) : undefined;
    const results = await db
      .select()
      .from(blogPosts)
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(whereCondition)
      .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt));

    return results.map(row => ({
      ...row.blog_posts,
      category: row.blog_categories || undefined
    }));
  }

  async getBlogPostsByCategory(categoryId: string): Promise<BlogPost[]> {
    return await db
      .select()
      .from(blogPosts)
      .where(and(eq(blogPosts.categoryId, categoryId), eq(blogPosts.status, 'published')))
      .orderBy(desc(blogPosts.publishedAt));
  }

  async getBlogPost(id: string): Promise<(BlogPost & { category?: BlogCategory }) | undefined> {
    const results = await db
      .select()
      .from(blogPosts)
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(eq(blogPosts.id, id));

    if (results.length === 0) return undefined;
    return {
      ...results[0].blog_posts,
      category: results[0].blog_categories || undefined
    };
  }

  async getBlogPostBySlug(slug: string): Promise<(BlogPost & { category?: BlogCategory }) | undefined> {
    const results = await db
      .select()
      .from(blogPosts)
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(eq(blogPosts.slug, slug));

    if (results.length === 0) return undefined;
    return {
      ...results[0].blog_posts,
      category: results[0].blog_categories || undefined
    };
  }

  async getFeaturedBlogPosts(limit: number = 5): Promise<(BlogPost & { category?: BlogCategory })[]> {
    const results = await db
      .select()
      .from(blogPosts)
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(and(eq(blogPosts.isFeatured, true), eq(blogPosts.status, 'published')))
      .orderBy(desc(blogPosts.publishedAt))
      .limit(limit);

    return results.map(row => ({
      ...row.blog_posts,
      category: row.blog_categories || undefined
    }));
  }

  async createBlogPost(post: InsertBlogPost): Promise<BlogPost> {
    const [created] = await db.insert(blogPosts).values(post).returning();
    return created;
  }

  async updateBlogPost(id: string, updates: Partial<BlogPost>): Promise<BlogPost> {
    const [updated] = await db
      .update(blogPosts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(blogPosts.id, id))
      .returning();
    return updated;
  }

  async deleteBlogPost(id: string): Promise<void> {
    await db.delete(blogPosts).where(eq(blogPosts.id, id));
  }

  async incrementBlogPostViews(id: string): Promise<void> {
    await db
      .update(blogPosts)
      .set({ viewCount: sql`${blogPosts.viewCount} + 1` })
      .where(eq(blogPosts.id, id));
  }

  // Glossary Term methods
  async getGlossaryTerms(category?: string): Promise<GlossaryTerm[]> {
    const whereCondition = category ? eq(glossaryTerms.category, category) : undefined;
    return await db
      .select()
      .from(glossaryTerms)
      .where(whereCondition)
      .orderBy(glossaryTerms.term);
  }

  async getGlossaryTerm(id: string): Promise<GlossaryTerm | undefined> {
    const [term] = await db.select().from(glossaryTerms).where(eq(glossaryTerms.id, id));
    return term || undefined;
  }

  async getGlossaryTermBySlug(slug: string): Promise<GlossaryTerm | undefined> {
    const [term] = await db.select().from(glossaryTerms).where(eq(glossaryTerms.slug, slug));
    return term || undefined;
  }

  async createGlossaryTerm(term: InsertGlossaryTerm): Promise<GlossaryTerm> {
    const [created] = await db.insert(glossaryTerms).values(term).returning();
    return created;
  }

  async updateGlossaryTerm(id: string, updates: Partial<GlossaryTerm>): Promise<GlossaryTerm> {
    const [updated] = await db
      .update(glossaryTerms)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(glossaryTerms.id, id))
      .returning();
    return updated;
  }

  async deleteGlossaryTerm(id: string): Promise<void> {
    await db.delete(glossaryTerms).where(eq(glossaryTerms.id, id));
  }

  // Case Study methods
  async getCaseStudies(status?: string): Promise<CaseStudy[]> {
    const whereCondition = status ? eq(caseStudies.status, status) : undefined;
    return await db
      .select()
      .from(caseStudies)
      .where(whereCondition)
      .orderBy(desc(caseStudies.publishedAt), desc(caseStudies.createdAt));
  }

  async getCaseStudy(id: string): Promise<CaseStudy | undefined> {
    const [study] = await db.select().from(caseStudies).where(eq(caseStudies.id, id));
    return study || undefined;
  }

  async getCaseStudyBySlug(slug: string): Promise<CaseStudy | undefined> {
    const [study] = await db.select().from(caseStudies).where(eq(caseStudies.slug, slug));
    return study || undefined;
  }

  async getFeaturedCaseStudies(limit: number = 3): Promise<CaseStudy[]> {
    return await db
      .select()
      .from(caseStudies)
      .where(and(eq(caseStudies.isFeatured, true), eq(caseStudies.status, 'published')))
      .orderBy(desc(caseStudies.publishedAt))
      .limit(limit);
  }

  async createCaseStudy(caseStudy: InsertCaseStudy): Promise<CaseStudy> {
    const [created] = await db.insert(caseStudies).values(caseStudy).returning();
    return created;
  }

  async updateCaseStudy(id: string, updates: Partial<CaseStudy>): Promise<CaseStudy> {
    const [updated] = await db
      .update(caseStudies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(caseStudies.id, id))
      .returning();
    return updated;
  }

  async deleteCaseStudy(id: string): Promise<void> {
    await db.delete(caseStudies).where(eq(caseStudies.id, id));
  }

  // Resource methods
  async getResources(type?: string, category?: string): Promise<Resource[]> {
    const conditions = [];
    if (type) conditions.push(eq(resources.type, type));
    if (category) conditions.push(eq(resources.category, category));
    
    return await db
      .select()
      .from(resources)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(resources.createdAt));
  }

  async getResource(id: string): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    return resource || undefined;
  }

  async getResourceBySlug(slug: string): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.slug, slug));
    return resource || undefined;
  }

  async createResource(resource: InsertResource): Promise<Resource> {
    const [created] = await db.insert(resources).values(resource).returning();
    return created;
  }

  async updateResource(id: string, updates: Partial<Resource>): Promise<Resource> {
    const [updated] = await db
      .update(resources)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(resources.id, id))
      .returning();
    return updated;
  }

  async deleteResource(id: string): Promise<void> {
    await db.delete(resources).where(eq(resources.id, id));
  }

  async incrementResourceDownloads(id: string): Promise<void> {
    await db
      .update(resources)
      .set({ downloadCount: sql`${resources.downloadCount} + 1` })
      .where(eq(resources.id, id));
  }
}

export const storage = new DatabaseStorage();
