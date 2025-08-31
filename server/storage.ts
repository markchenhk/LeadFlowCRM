import { 
  users, companies, contacts, crawlSessions, apiServiceSettings, globalApiSettings,
  type User, type InsertUser,
  type Company, type InsertCompany,
  type Contact, type InsertContact,
  type CrawlSession, type InsertCrawlSession,
  type ApiServiceSettings, type InsertApiServiceSettings,
  type GlobalApiSettings, type InsertGlobalApiSettings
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
  getCompany(id: string): Promise<Company | undefined>;
  getCompanyByDomain(domain: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, updates: Partial<Company>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;

  // Contact methods
  getContacts(): Promise<(Contact & { company: Company })[]>;
  getContactsByCompany(companyId: string): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  createContacts(contacts: InsertContact[]): Promise<Contact[]>;
  updateContact(id: string, updates: Partial<Contact>): Promise<Contact>;
  deleteContact(id: string): Promise<void>;
  searchContacts(query: string): Promise<(Contact & { company: Company })[]>;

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

  // Analytics methods
  getStats(): Promise<{
    totalContacts: number;
    totalCompanies: number;
    activeLeads: number;
    successRate: number;
  }>;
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

  async getContactsByCompany(companyId: string): Promise<Contact[]> {
    return await db.select().from(contacts).where(eq(contacts.companyId, companyId));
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

  // Analytics methods
  async getStats(): Promise<{
    totalContacts: number;
    totalCompanies: number;
    activeLeads: number;
    successRate: number;
  }> {
    try {
      // Get basic counts
      const allContacts = await db.select().from(contacts);
      const allCompanies = await db.select().from(companies);
      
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
}

export const storage = new DatabaseStorage();
