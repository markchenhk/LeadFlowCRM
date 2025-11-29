import express, { type Express } from "express";
import { createServer, type Server } from "http";
import cookieParser from "cookie-parser";
import { storage } from "./storage";
import { 
  authenticateUser, 
  requireAdmin, 
  loginUser, 
  registerUser, 
  deleteSession,
  createSession,
  type AuthenticatedRequest 
} from "./auth";
import { loginSchema, registerSchema } from "../shared/schema";
import { insertCompanySchema, insertContactSchema, insertCrawlSessionSchema, insertApiServiceSettingsSchema, insertLeadFinderConfigSchema, insertLeadRecommendationSchema, insertBlogCategorySchema, insertBlogPostSchema, insertGlossaryTermSchema, insertCaseStudySchema, insertResourceSchema } from "@shared/schema";
import { spawn } from "child_process";
import path from "path";
import { EmailDiscoveryManager } from "./services/email-discovery";
import { createHunterService } from "./services/hunter";
import { OpenRouterService } from "./services/openrouter";
import { verificationService } from "./services/verification";
import Stripe from "stripe";
import { paypalService } from "./services/paypal";

// Initialize Stripe
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-08-27.basil",
});

// Background email finding function
async function processEmailFindingForContacts(contacts: any[]) {
  try {
    const hunterService = await createHunterService();
    if (!hunterService) {
      console.log('Hunter.io service not available, skipping email finding');
      return;
    }
    
    for (const contact of contacts) {
      try {
        if (!contact.name || !contact.companyId) continue;
        
        // Get company details
        const company = await storage.getCompany(contact.companyId);
        if (!company || !company.domain) continue;
        
        console.log(`Finding email for ${contact.name} at ${company.domain}...`);
        
        // Parse first and last name from contact name
        const nameParts = contact.name.trim().split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        if (!firstName) continue;
        
        // Try to find specific email first
        let emailFound = false;
        
        try {
          const hunterResult = await hunterService.findEmail({
            domain: company.domain,
            firstName: firstName,
            lastName: lastName,
            company: company.name
          });
          
          if (hunterResult && hunterResult.data.email) {
            // Update contact with found personal email
            const isVerified = hunterResult.data.verification?.status === 'valid';
            await storage.updateContact(contact.id, {
              email: hunterResult.data.email,
              isVerified: isVerified,
              status: isVerified ? "email" : "discovered"
            });
            
            console.log(`Updated ${contact.name} with personal email: ${hunterResult.data.email}`);
            emailFound = true;
          }
        } catch (personalEmailError) {
          console.log(`No personal email found for ${contact.name}, trying generic emails...`);
        }
        
        // If no personal email found, try domain search for generic emails
        if (!emailFound) {
          try {
            const domainResult = await hunterService.getDomainSearch(company.domain, 10);
            
            if (domainResult && domainResult.data && domainResult.data.emails) {
              // Filter generic emails and find highest confidence
              const genericEmails = domainResult.data.emails.filter((email: any) => 
                email.type === 'generic' && email.value
              );
              
              if (genericEmails.length > 0) {
                // Sort by confidence and get the highest
                const bestGenericEmail = genericEmails.sort((a: any, b: any) => 
                  (b.confidence || 0) - (a.confidence || 0)
                )[0];
                
                // Update contact with best generic email
                await storage.updateContact(contact.id, {
                  email: bestGenericEmail.value,
                  isVerified: false, // Generic emails are not verified
                  status: "discovered"
                });
                
                console.log(`Updated ${contact.name} with generic email: ${bestGenericEmail.value} (${bestGenericEmail.confidence}% confidence)`);
              }
            }
          } catch (genericEmailError) {
            console.log(`No generic emails found for ${contact.name} at ${company.domain}`);
          }
        }
      } catch (contactError) {
        console.error(`Failed to find email for contact ${contact.id}:`, contactError);
        // Continue with next contact even if one fails
      }
    }
  } catch (error) {
    console.error('Error in background email finding:', error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Add cookie parser middleware
  app.use(cookieParser());

  // Health check endpoint for Docker
  app.get('/api/health', (req, res) => {
    res.status(200).json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development'
    });
  });

  // SEO files - serve robots.txt and sitemap.xml
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.sendFile(path.join(process.cwd(), 'client/public/robots.txt'));
  });

  app.get('/sitemap.xml', (req, res) => {
    res.type('application/xml');
    res.sendFile(path.join(process.cwd(), 'client/public/sitemap.xml'));
  });

  // Authentication routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const loginData = loginSchema.parse(req.body);
      const result = await loginUser(loginData);
      
      if (!result) {
        return res.status(401).json({ message: 'Invalid username or password' });
      }

      const { user, token } = result;
      
      // Set HTTP-only cookie with production-safe settings
      const cookieOptions: any = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        path: '/'
      };
      
      res.cookie('authToken', token, cookieOptions);

      // Return user data (without password)
      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword, token });
    } catch (error) {
      console.error('Login error:', error);
      res.status(400).json({ message: 'Invalid login data' });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const registerData = registerSchema.parse(req.body);
      const user = await registerUser(registerData);
      
      // Return user data (without password)
      const { password: _, ...userWithoutPassword } = user;
      res.status(201).json({ user: userWithoutPassword });
    } catch (error: any) {
      console.error('Registration error:', error);
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({ message: 'Username already exists' });
      }
      res.status(400).json({ message: 'Registration failed' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.authToken;
    
    if (token) {
      await deleteSession(token);
    }
    
    res.clearCookie('authToken');
    res.json({ message: 'Logged out successfully' });
  });

  app.get('/api/auth/me', authenticateUser, async (req: AuthenticatedRequest, res) => {
    const { password: _, ...userWithoutPassword } = req.user!;
    res.json({ user: userWithoutPassword });
  });

  // Google OAuth routes with better error handling
  app.get('/api/auth/google', async (req, res, next) => {
    try {
      const { passport } = await import('./google-auth.js');
      passport.authenticate('google', {
        scope: ['profile', 'email']
      })(req, res, next);
    } catch (error) {
      console.error('Google OAuth init error:', error);
      res.redirect('/?error=oauth_init_failed');
    }
  });

  app.get('/rest/oauth2-credential/callback', async (req, res, next) => {
    console.log('🎯 Google OAuth callback URL hit with query:', req.query);
    console.log('🎯 Google OAuth callback headers host:', req.headers.host);
    console.log('🎯 Google OAuth callback req.url:', req.url);

    try {
      const { passport } = await import('./google-auth.js');
      passport.authenticate('google', {
        failureRedirect: '/?error=google_auth_failed'
      })(req, res, async (err: any) => {
        if (err) {
          console.error('Google OAuth error details:', {
            message: err.message,
            code: err.code,
            name: err.name,
            stack: err.stack
          });
          return res.redirect('/?error=google_auth_failed&details=' + encodeURIComponent(err.message));
        }

        // Success - create session token and redirect
        const user = req.user as any;
        console.log('Google OAuth success, user:', user ? 'found' : 'not found');

        if (user) {
          try {
            const token = await createSession(user.id);
            console.log('Session created for user:', user.id, 'token:', token.substring(0, 10) + '...');
            console.log('Setting cookie on domain:', req.headers.host);
            
            // Set HTTP-only cookie with production-safe settings
            const cookieOptions: any = {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
              maxAge: 24 * 60 * 60 * 1000, // 24 hours
              path: '/'
            };
            
            res.cookie('authToken', token, cookieOptions);
            console.log('Redirecting to home page with success');
            res.redirect('/?success=google_auth');
          } catch (error) {
            console.error('Session creation error:', error);
            res.redirect('/?error=session_failed');
          }
        } else {
          console.log('No user found after Google OAuth callback');
          res.redirect('/?error=google_auth_failed&reason=no_user');
        }
      });
    } catch (error) {
      console.error('Google OAuth callback import error:', error);
      res.redirect('/?error=oauth_callback_failed');
    }
  });
  
  // Global API Settings routes (Admin only)
  app.get("/api/admin/global-settings", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const settings = await storage.getGlobalApiSettings();
      res.json(settings);
    } catch (error) {
      console.error('Error fetching global settings:', error);
      res.status(500).json({ message: "Failed to fetch global settings" });
    }
  });

  app.post("/api/admin/global-settings", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const setting = await storage.createGlobalApiSetting(req.body);
      res.json(setting);
    } catch (error) {
      console.error('Error creating global setting:', error);
      res.status(400).json({ message: "Failed to create global setting" });
    }
  });

  app.put("/api/admin/global-settings/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const setting = await storage.updateGlobalApiSetting(req.params.id, req.body);
      res.json(setting);
    } catch (error) {
      console.error('Error updating global setting:', error);
      res.status(400).json({ message: "Failed to update global setting" });
    }
  });

  app.delete("/api/admin/global-settings/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await storage.deleteGlobalApiSetting(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting global setting:', error);
      res.status(400).json({ message: "Failed to delete global setting" });
    }
  });

  // Visitor Analytics API (Admin only)
  app.get("/api/admin/visitor-analytics", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const analytics = await storage.getVisitorAnalytics(days);
      res.json(analytics);
    } catch (error) {
      console.error('Error fetching visitor analytics:', error);
      res.status(500).json({ message: "Failed to fetch visitor analytics" });
    }
  });

  // Company routes
  app.get("/api/companies", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const companies = await storage.getCompaniesByUser(req.user!.id);
      res.json(companies);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.post("/api/companies", authenticateUser as any, async (req: AuthenticatedRequest, res) => {
    try {
      const { contactEmail, ...companyData } = req.body;
      console.log('Received company data:', companyData);
      console.log('User from request:', req.user);
      const parsed = insertCompanySchema.parse({ ...companyData, userId: req.user!.id });
      console.log('Parsed company data:', parsed);
      const company = await storage.createCompany(parsed);
      console.log('Created company:', company);
      
      // If contact email provided, create a contact for this company
      if (contactEmail && contactEmail.trim()) {
        try {
          await storage.createContact({
            companyId: company.id,
            name: "Primary Contact",
            email: contactEmail.trim(),
            source: "manual",
            status: "discovered"
          });
        } catch (contactError) {
          console.error('Failed to create contact for company:', contactError);
          // Don't fail the company creation if contact creation fails
        }
      }
      
      res.json(company);
    } catch (error) {
      console.error('Company creation error:', error);
      res.status(400).json({ message: "Invalid company data", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get("/api/companies/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch company" });
    }
  });

  app.put("/api/companies/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const parsed = insertCompanySchema.partial().parse(req.body);
      const company = await storage.updateCompany(req.params.id, parsed);
      res.json(company);
    } catch (error) {
      console.error('Company update error:', error);
      res.status(400).json({ message: "Failed to update company", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.delete("/api/companies/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const companyId = req.params.id;
      
      // First check if company has contacts
      const companyContacts = await storage.getContactsByCompany(companyId);
      
      if (companyContacts.length > 0) {
        return res.status(400).json({ 
          message: "Cannot delete company with existing contacts. Please delete all contacts first or reassign them to another company." 
        });
      }
      
      // Delete associated crawl sessions first, then the company
      await storage.deleteCrawlSessionsByCompany(companyId);
      await storage.deleteCompany(companyId);
      res.status(204).send();
    } catch (error) {
      console.error('Company deletion error:', error);
      res.status(500).json({ 
        message: "Failed to delete company",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Check and update Odoo status for companies
  app.post("/api/companies/check-odoo", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const odooUrl = process.env.ODOO_URL;
      const odooDb = process.env.ODOO_DATABASE;
      const odooUsername = process.env.ODOO_USERNAME;
      const odooApiKey = process.env.ODOO_API_KEY;

      if (!odooUrl || !odooDb || !odooUsername || !odooApiKey) {
        return res.status(400).json({ message: "Odoo credentials not configured" });
      }

      // Get all companies for the user
      const companies = await storage.getCompaniesByUser(req.user.id);
      
      if (companies.length === 0) {
        return res.json({ checked: 0, companies: [] });
      }

      const { OdooService } = await import('./services/odoo');
      const odooService = new OdooService({
        url: odooUrl,
        database: odooDb,
        username: odooUsername,
        apiKey: odooApiKey
      });

      // Get all domains
      const domains = companies.map(c => c.domain);
      
      // Batch check domains in Odoo
      const results = await odooService.checkDomainsExist(domains);

      // Update each company with Odoo status
      const updatedCompanies = [];
      for (const company of companies) {
        const odooCheck = results[company.domain];
        if (odooCheck) {
          const updated = await storage.updateCompany(company.id, {
            odooStatus: odooCheck.exists ? 'exists' : 'new',
            odooCheckedAt: new Date()
          });
          updatedCompanies.push(updated);
        }
      }

      res.json({ 
        checked: updatedCompanies.length, 
        companies: updatedCompanies 
      });
    } catch (error: any) {
      console.error('Error checking Odoo status:', error);
      res.status(500).json({ message: error.message || "Failed to check Odoo status" });
    }
  });

  // Bulk import companies to Odoo
  app.post("/api/companies/import-to-odoo", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { companyIds } = req.body;

      if (!Array.isArray(companyIds) || companyIds.length === 0) {
        return res.status(400).json({ message: "Company IDs array is required" });
      }

      const odooUrl = process.env.ODOO_URL;
      const odooDb = process.env.ODOO_DATABASE;
      const odooUsername = process.env.ODOO_USERNAME;
      const odooApiKey = process.env.ODOO_API_KEY;

      if (!odooUrl || !odooDb || !odooUsername || !odooApiKey) {
        return res.status(400).json({ message: "Odoo credentials not configured" });
      }

      // Get companies by IDs
      const companies = [];
      for (const id of companyIds) {
        const company = await storage.getCompany(id);
        if (company) {
          companies.push(company);
        }
      }

      if (companies.length === 0) {
        return res.status(404).json({ message: "No companies found" });
      }

      const { OdooService } = await import('./services/odoo');
      const odooService = new OdooService({
        url: odooUrl,
        database: odooDb,
        username: odooUsername,
        apiKey: odooApiKey
      });

      // Prepare company data for Odoo
      const companiesToImport = companies.map(company => ({
        name: company.name,
        website: company.website || company.domain,
        email: company.email || undefined
      }));

      // Batch create partners in Odoo
      const result = await odooService.batchCreatePartners(companiesToImport);

      // Update companies with Odoo status
      for (let i = 0; i < companies.length; i++) {
        const company = companies[i];
        const importResult = result.results[i];
        
        if (importResult && importResult.success) {
          await storage.updateCompany(company.id, {
            odooStatus: 'exists',
            odooCheckedAt: new Date(),
            odooId: importResult.partnerId
          });
        }
      }

      res.json({
        created: result.created,
        failed: result.failed,
        results: result.results
      });
    } catch (error: any) {
      console.error('Error importing companies to Odoo:', error);
      res.status(500).json({ message: error.message || "Failed to import companies to Odoo" });
    }
  });

  // Bulk import contacts to Odoo
  app.post("/api/contacts/import-to-odoo", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { contactIds } = req.body;

      if (!Array.isArray(contactIds) || contactIds.length === 0) {
        return res.status(400).json({ message: "Contact IDs array is required" });
      }

      const odooUrl = process.env.ODOO_URL;
      const odooDb = process.env.ODOO_DATABASE;
      const odooUsername = process.env.ODOO_USERNAME;
      const odooApiKey = process.env.ODOO_API_KEY;

      if (!odooUrl || !odooDb || !odooUsername || !odooApiKey) {
        return res.status(400).json({ message: "Odoo credentials not configured" });
      }

      // Get contacts by IDs
      const contacts = [];
      for (const id of contactIds) {
        const contact = await storage.getContact(id);
        if (contact) {
          // Get the company to access odooId
          const company = await storage.getCompany(contact.companyId);
          if (company) {
            contacts.push({ ...contact, company });
          }
        }
      }

      if (contacts.length === 0) {
        return res.status(404).json({ message: "No contacts found" });
      }

      const { OdooService } = await import('./services/odoo');
      const odooService = new OdooService({
        url: odooUrl,
        database: odooDb,
        username: odooUsername,
        apiKey: odooApiKey
      });

      // Prepare contact data for Odoo
      const contactsToImport = contacts.map(contact => ({
        name: contact.name || contact.email.split('@')[0],
        email: contact.email,
        parentId: contact.company.odooId || undefined, // Related Company External ID
        title: contact.title || undefined,
        phone: contact.phone || undefined
      }));

      // Batch create contact partners in Odoo
      const result = await odooService.batchCreateContactPartners(contactsToImport);

      res.json({
        created: result.created,
        failed: result.failed,
        results: result.results
      });
    } catch (error: any) {
      console.error('Error importing contacts to Odoo:', error);
      res.status(500).json({ message: error.message || "Failed to import contacts to Odoo" });
    }
  });

  // Enrich companies with location data from domain TLD  
  app.post("/api/companies/enrich-locations", async (req, res) => {
    try {
      const companies = await storage.getCompanies();
      let enrichedCount = 0;

      for (const company of companies) {
        if (!company.location && company.domain) {
          // Simple heuristics based on domain TLD
          let location = null;
          
          if (company.domain.endsWith('.hk')) location = 'Hong Kong';
          else if (company.domain.endsWith('.cn')) location = 'China';
          else if (company.domain.endsWith('.jp')) location = 'Japan';
          else if (company.domain.endsWith('.kr')) location = 'South Korea';
          else if (company.domain.endsWith('.sg')) location = 'Singapore';
          else if (company.domain.endsWith('.tw')) location = 'Taiwan';
          else if (company.domain.endsWith('.au')) location = 'Australia';
          else if (company.domain.endsWith('.nz')) location = 'New Zealand';
          else if (company.domain.endsWith('.uk') || company.domain.endsWith('.co.uk')) location = 'United Kingdom';
          else if (company.domain.endsWith('.de')) location = 'Germany';
          else if (company.domain.endsWith('.fr')) location = 'France';
          else if (company.domain.endsWith('.it')) location = 'Italy';
          else if (company.domain.endsWith('.es')) location = 'Spain';
          else if (company.domain.endsWith('.ca')) location = 'Canada';
          else if (company.domain.endsWith('.com') || company.domain.endsWith('.org') || company.domain.endsWith('.net')) location = 'United States';

          if (location) {
            await storage.updateCompany(company.id, { location });
            enrichedCount++;
          }
        }
      }

      res.json({ message: `Enriched ${enrichedCount} companies with location data`, enrichedCount });
    } catch (error) {
      console.error('Location enrichment error:', error);
      res.status(500).json({ message: "Failed to enrich company locations" });
    }
  });

  // Discover company general email from existing contacts
  app.post("/api/companies/:id/discover-email", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      // Get company
      const company = await storage.getCompany(id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }

      // Get all contacts for this company
      const contacts = await storage.getContactsByCompany(id);
      
      if (contacts.length === 0) {
        return res.status(404).json({ message: "No contacts found for this company" });
      }

      // Find a general company email (prefer info@, contact@, hello@, etc.)
      let companyEmail = null;
      const generalPrefixes = ['info', 'contact', 'hello', 'support', 'sales', 'admin', 'general'];

      // First try to find a general email
      const generalContact = contacts.find(contact => {
        const emailPrefix = contact.email.split('@')[0].toLowerCase();
        return generalPrefixes.some(prefix => emailPrefix.includes(prefix));
      });

      if (generalContact) {
        companyEmail = generalContact.email;
      } else if (contacts[0]) {
        // If no general email found, use the first contact's email
        companyEmail = contacts[0].email;
      }

      if (!companyEmail) {
        return res.status(404).json({ message: "No email found for this company" });
      }

      // Update company with discovered email
      const updatedCompany = await storage.updateCompany(id, { email: companyEmail });

      res.json({ 
        email: companyEmail,
        company: updatedCompany
      });
    } catch (error: any) {
      console.error('Error discovering company email:', error);
      res.status(500).json({ message: error.message || "Failed to discover company email" });
    }
  });

  // Contact routes
  app.get("/api/contacts", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { search } = req.query;
      let contacts;
      
      if (search && typeof search === 'string') {
        contacts = await storage.searchContactsByUser(req.user!.id, search);
      } else {
        contacts = await storage.getContactsByUser(req.user!.id);
      }
      
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.get("/api/contacts/company/:companyId", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const contacts = await storage.getContactsByCompanyAndUser(req.params.companyId, req.user!.id);
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch company contacts" });
    }
  });

  // Manual contact creation
  app.post("/api/contacts/manual", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { name, email, title, department, linkedinUrl, companyName, companyDomain } = req.body;
      
      // Validate required fields
      if (!name || !email || !companyName || !companyDomain) {
        return res.status(400).json({ 
          message: "Name, email, company name, and company domain are required" 
        });
      }

      // Check if contact with this email already exists for this user
      const existingContacts = await storage.getContactsByUser(req.user!.id);
      const existingContact = existingContacts.find(c => c.email === email);
      if (existingContact) {
        return res.status(409).json({ 
          message: "A contact with this email already exists" 
        });
      }

      // Find or create company for this user
      const companies = await storage.getCompaniesByUser(req.user!.id);
      let company = companies.find(c => 
        c.domain === companyDomain || c.name.toLowerCase() === companyName.toLowerCase()
      );
      
      if (!company) {
        company = await storage.createCompany({
          name: companyName,
          domain: companyDomain,
          website: `https://${companyDomain}`,
          description: "Company added through manual contact entry",
          userId: req.user!.id
        });
      }

      // Create contact
      const contactData = {
        name,
        email,
        title: title || null,
        department: department || null,
        linkedinUrl: linkedinUrl || null,
        companyId: company.id,
        source: "manual",
        status: "email" as const, // Manual contacts have verified emails
      };

      const contact = await storage.createContact(contactData);
      res.json(contact);
    } catch (error) {
      console.error('Manual contact creation error:', error);
      res.status(500).json({ 
        message: "Failed to create contact",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.post("/api/contacts", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const parsed = insertContactSchema.parse(req.body);
      const contact = await storage.createContact(parsed);
      res.json(contact);
    } catch (error) {
      res.status(400).json({ message: "Invalid contact data" });
    }
  });

  app.post("/api/contacts/batch", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { contacts: contactsData } = req.body;
      if (!Array.isArray(contactsData)) {
        return res.status(400).json({ message: "Contacts must be an array" });
      }
      
      // Check existing contacts and update them if we have better domain information
      const existingContacts = await storage.getContactsByUser(req.user!.id);
      const existingEmailMap = new Map(existingContacts.map(c => [c.email.toLowerCase(), c]));
      
      // Separate new contacts from existing ones that need updates
      const newContactsData: any[] = [];
      const contactsToUpdate: any[] = [];
      
      for (const contact of contactsData) {
        const existingContact = existingEmailMap.get(contact.email.toLowerCase());
        if (existingContact) {
          // If we have better domain information, update the existing contact's company
          if (contact.companyDomain && existingContact.company?.domain !== contact.companyDomain) {
            contactsToUpdate.push({ existing: existingContact, update: contact });
          }
        } else {
          newContactsData.push(contact);
        }
      }
      
      // Update existing contacts' companies with better domain information
      const updatedContacts = [];
      for (const { existing, update } of contactsToUpdate) {
        if (existing.company) {
          // Check if another company already has this domain
          const companies = await storage.getCompanies();
          const existingCompanyWithDomain = companies.find(c => 
            c.domain === update.companyDomain && c.id !== existing.company.id
          );
          
          if (existingCompanyWithDomain) {
            // If another company already has this domain, merge contacts to that company
            await storage.updateContact(existing.id, {
              companyId: existingCompanyWithDomain.id
            });
            updatedContacts.push({ ...existing, company: existingCompanyWithDomain });
          } else {
            // Safe to update the domain
            const updatedCompany = await storage.updateCompany(existing.company.id, {
              domain: update.companyDomain,
              website: update.companyUrl || `https://${update.companyDomain}`,
            });
            updatedContacts.push({ ...existing, company: updatedCompany });
          }
        }
      }
      
      if (newContactsData.length === 0) {
        return res.json(updatedContacts); // Return updated contacts
      }
      
      // Handle contacts without company - create default company BEFORE parsing
      // Process sequentially to avoid race conditions with company creation
      const processedContacts = [];
      for (const contact of newContactsData) {
          if ((!contact.companyId || contact.companyId === null) && contact.companyName) {
            // Try to find existing company by name first (only user's companies)
            const companies = await storage.getCompaniesByUser(req.user!.id);
            let existingCompany = companies.find(c => 
              c.name.toLowerCase() === contact.companyName.toLowerCase()
            );
            
            if (!existingCompany) {
              // Extract domain from contact data if available (from Pubrio API)
              let actualDomain = `${contact.companyName.toLowerCase().replace(/\s+/g, '')}.com`;
              let actualWebsite = `https://${actualDomain}`;
              
              // If contact has company domain information from discovery API, use it
              if (contact.companyDomain) {
                actualDomain = contact.companyDomain;
                actualWebsite = contact.companyUrl || `https://${actualDomain}`;
              }
              
              // Check if a company with this domain already exists (only user's companies)
              const allCompanies = await storage.getCompaniesByUser(req.user!.id);
              const existingDomainCompany = allCompanies.find(c => c.domain === actualDomain);
              
              if (existingDomainCompany) {
                // Use the existing company with this domain
                existingCompany = existingDomainCompany;
              } else {
                // Create new company for this contact with location data
                const newCompany = await storage.createCompany({
                  name: contact.companyName,
                  userId: req.user!.id,
                  domain: actualDomain,
                  website: actualWebsite,
                  description: `Company discovered through API search`,
                  location: contact.companyLocation || contact.location || null,
                  industry: contact.industry || null,
                  size: contact.companySize?.toString() || null
                });
                existingCompany = newCompany;
              }
            } else if (contact.companyDomain && existingCompany && contact.companyDomain !== existingCompany.domain) {
              // Check if another company already has this domain before updating (only user's companies)
              const allCompanies = await storage.getCompaniesByUser(req.user!.id);
              const existingDomainCompany = allCompanies.find(c => 
                c.domain === contact.companyDomain && c.id !== existingCompany!.id
              );
              
              if (existingDomainCompany) {
                // Use the existing company with the correct domain
                existingCompany = existingDomainCompany;
              } else {
                // Safe to update the domain and location data
                const updatedCompany = await storage.updateCompany(existingCompany.id, {
                  domain: contact.companyDomain,
                  website: contact.companyUrl || `https://${contact.companyDomain}`,
                  description: existingCompany.description || `Company discovered through API search`,
                  location: contact.companyLocation || contact.location || existingCompany.location,
                  industry: contact.industry || existingCompany.industry,
                  size: contact.companySize?.toString() || existingCompany.size
                });
                existingCompany = updatedCompany;
              }
            }
            
            contact.companyId = existingCompany.id;
          } else if (!contact.companyId || contact.companyId === null) {
            // Create generic "Discovered Contacts" company (only check user's companies)
            const companies = await storage.getCompaniesByUser(req.user!.id);
            let defaultCompany = companies.find(c => c.name === "Discovered Contacts");
            
            if (!defaultCompany) {
              defaultCompany = await storage.createCompany({
                name: "Discovered Contacts",
                userId: req.user!.id,
                domain: "discovered-contacts.com",
                website: "https://discovered-contacts.com",
                description: "Default company for contacts discovered through API searches"
              });
            }
            
            contact.companyId = defaultCompany.id;
          }
          
          // Remove companyName and domain fields from contact data before parsing
          const { companyName, companyDomain, companyUrl, ...contactWithoutCompanyName } = contact;
          processedContacts.push({
            ...contactWithoutCompanyName,
            companyId: contactWithoutCompanyName.companyId
          });
        }
      
      const parsed = processedContacts.map(contact => insertContactSchema.parse(contact));
      const contacts = await storage.createContacts(parsed);
      
      // Automatically trigger email finding for contacts without real emails
      const contactsNeedingEmails = contacts.filter(contact => 
        !contact.email || contact.email === "Email not available" || contact.email.includes("@no-email-access")
      );
      
      if (contactsNeedingEmails.length > 0) {
        // Process email finding in background (don't wait for completion)
        processEmailFindingForContacts(contactsNeedingEmails);
      }
      
      res.json(contacts);
    } catch (error) {
      console.error('Batch contact creation error:', error);
      res.status(400).json({ 
        message: "Invalid contacts data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.put("/api/contacts/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const contact = await storage.updateContact(req.params.id, req.body);
      res.json(contact);
    } catch (error) {
      res.status(400).json({ message: "Failed to update contact" });
    }
  });

  app.delete("/api/contacts/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      await storage.deleteContact(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  // Crawl session routes
  app.get("/api/crawl-sessions", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const sessions = await storage.getCrawlSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch crawl sessions" });
    }
  });

  app.post("/api/crawl", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { url, companyId } = req.body;
      
      if (!url || !companyId) {
        return res.status(400).json({ message: "URL and company ID are required" });
      }

      // Create crawl session
      const session = await storage.createCrawlSession({
        url,
        companyId,
        status: "pending",
      });

      // Start crawling process
      const pythonScript = path.resolve(import.meta.dirname, "services", "crawler.py");
      const crawlProcess = spawn("python3", [pythonScript, url, session.id], {
        stdio: ["pipe", "pipe", "pipe"],
      });

      // Update session status
      await storage.updateCrawlSession(session.id, { status: "crawling" });

      let stdout = "";
      let stderr = "";

      crawlProcess.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      crawlProcess.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      crawlProcess.on("close", async (code) => {
        try {
          if (code === 0) {
            const result = JSON.parse(stdout);
            
            // Update session with results
            await storage.updateCrawlSession(session.id, {
              status: "completed",
              emailsFound: result.emails.length,
              pagesScanned: result.pagesScanned,
              completedAt: new Date(),
            });

            // Update company last crawled time
            await storage.updateCompany(companyId, {
              lastCrawledAt: new Date(),
            });

          } else {
            await storage.updateCrawlSession(session.id, {
              status: "failed",
              errors: { stderr, code },
              completedAt: new Date(),
            });
          }
        } catch (parseError) {
          await storage.updateCrawlSession(session.id, {
            status: "failed",
            errors: { parseError: parseError instanceof Error ? parseError.message : String(parseError), stderr },
            completedAt: new Date(),
          });
        }
      });

      res.json({ sessionId: session.id, status: "started" });
    } catch (error) {
      res.status(500).json({ message: "Failed to start crawling" });
    }
  });

  app.get("/api/crawl/:sessionId/results", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const session = await storage.getCrawlSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ message: "Crawl session not found" });
      }

      if (session.status !== "completed") {
        return res.json({ status: session.status, emails: [] });
      }

      // Get the crawl results from Python script output
      const pythonScript = path.resolve(import.meta.dirname, "services", "crawler.py");
      const resultProcess = spawn("python3", [pythonScript, "--get-results", req.params.sessionId]);

      let stdout = "";
      resultProcess.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      resultProcess.on("close", (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(stdout);
            res.json({ status: "completed", ...result });
          } catch (error) {
            res.status(500).json({ message: "Failed to parse crawl results" });
          }
        } else {
          res.status(500).json({ message: "Failed to get crawl results" });
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch crawl results" });
    }
  });

  // Email finder routes using Hunter.io
  app.post("/api/contacts/:id/find-email", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const contactId = req.params.id;
      const contact = await storage.getContact(contactId);
      
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }

      // Get company information for domain
      const company = await storage.getCompany(contact.companyId);
      if (!company) {
        return res.status(400).json({ message: "Company not found for contact" });
      }

      const hunterService = await createHunterService();
      if (!hunterService) {
        return res.status(503).json({ message: "Hunter.io service not available. Please configure API key in settings." });
      }

      // Extract domain from company website
      const domain = company.domain || company.website?.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
      if (!domain) {
        return res.status(400).json({ message: "No domain found for company" });
      }

      // Use Hunter.io to find email
      const contactName = contact.name || contact.email?.split('@')[0] || 'Unknown';
      const nameParts = contactName.split(' ').filter(part => part.length > 0);
      const firstName = nameParts[0] || 'Unknown';
      let lastName = nameParts.slice(1).join(' ') || '';
      
      // Hunter.io rejects single-letter last names, so we need to handle them
      if (lastName.length === 1) {
        // Use a generic last name for single-letter surnames
        lastName = 'Contact';
      } else if (!lastName) {
        // If no last name at all, use generic
        lastName = 'Contact';
      }
      
      console.log(`Searching Hunter.io for: ${firstName} ${lastName} at ${domain} (${company.name})`);
      
      // Use only the exact domain from the company record - no variations
      const result = await hunterService.findEmail({
        domain,
        firstName,
        lastName,
        company: company.name
      });

      console.log('Hunter.io final response:', JSON.stringify(result, null, 2));

      // Update contact with found email if available
      if (result.data && result.data.email) {
        const updatedContact = await storage.updateContact(contactId, {
          email: result.data.email,
          status: 'discovered'
        });
        
        res.json({
          contact: updatedContact,
          hunterData: {
            email: result.data.email,
            score: result.data.score,
            sources: result.data.sources,
            verification: result.data.verification
          }
        });
      } else {
        // Fallback: search for any emails under the same domain
        console.log(`No specific email found for ${firstName} ${lastName}. Searching for domain emails at ${domain}`);
        
        try {
          const domainSearch = await hunterService.getDomainSearch(domain, 10);
          console.log('Domain search result:', JSON.stringify(domainSearch, null, 2));
          
          if (domainSearch.data && domainSearch.data.emails && domainSearch.data.emails.length > 0) {
            // Return alternative emails for user confirmation
            res.json({
              contact,
              hunterData: {
                email: null,
                score: 0,
                message: "No specific email found for this contact",
                searchParams: { firstName, lastName, domain, company: company.name },
                alternatives: {
                  domain: domain,
                  emails: domainSearch.data.emails.map((email: any) => ({
                    email: email.value,
                    name: email.first_name && email.last_name ? `${email.first_name} ${email.last_name}` : null,
                    position: email.position,
                    department: email.department,
                    confidence: email.confidence,
                    type: email.type
                  }))
                }
              }
            });
          } else {
            res.json({
              contact,
              hunterData: {
                email: null,
                score: 0,
                message: result.data ? "No emails found for this domain" : "No data returned from Hunter.io",
                searchParams: { firstName, lastName, domain, company: company.name }
              }
            });
          }
        } catch (domainError) {
          console.error('Domain search failed:', domainError);
          res.json({
            contact,
            hunterData: {
              email: null,
              score: 0,
              message: "No email found for this contact and domain search failed",
              searchParams: { firstName, lastName, domain, company: company.name }
            }
          });
        }
      }
    } catch (error: any) {
      console.error('Error finding email:', error);
      res.status(500).json({ 
        message: "Failed to find email", 
        error: error.message 
      });
    }
  });

  // Endpoint to assign alternative email to contact
  app.post("/api/contacts/:id/assign-email", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const contactId = req.params.id;
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      const contact = await storage.getContact(contactId);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      
      // Update contact with selected email
      const updatedContact = await storage.updateContact(contactId, {
        email: email,
        status: 'discovered'
      });
      
      res.json({
        contact: updatedContact,
        message: "Email assigned successfully"
      });
    } catch (error: any) {
      console.error('Error assigning email:', error);
      res.status(500).json({ 
        message: "Failed to assign email", 
        error: error.message 
      });
    }
  });

  app.post("/api/contacts/:id/verify-email", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const contactId = req.params.id;
      const contact = await storage.getContact(contactId);
      
      if (!contact || !contact.email) {
        return res.status(400).json({ message: "Contact not found or has no email" });
      }

      const hunterService = await createHunterService();
      if (!hunterService) {
        return res.status(503).json({ message: "Hunter.io service not available" });
      }

      const verification = await hunterService.verifyEmail(contact.email);
      
      // Update contact status based on verification
      let newStatus = contact.status;
      if (verification.data.status === 'valid') {
        newStatus = 'verified';
      } else if (verification.data.status === 'invalid') {
        newStatus = 'invalid';
      }

      const updatedContact = await storage.updateContact(contactId, {
        status: newStatus
      });

      res.json({
        contact: updatedContact,
        verification: verification.data
      });
    } catch (error: any) {
      console.error('Error verifying email:', error);
      res.status(500).json({ 
        message: "Failed to verify email", 
        error: error.message 
      });
    }
  });

  // API Service Settings routes - User-specific settings
  app.get("/api/settings/services", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const settings = await storage.getApiServiceSettings(req.user.id);
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch API service settings" });
    }
  });

  app.get("/api/settings/services/:serviceName", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const setting = await storage.getApiServiceSetting(req.user.id, req.params.serviceName);
      if (!setting) {
        return res.status(404).json({ message: "Service setting not found" });
      }
      res.json(setting);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch service setting" });
    }
  });

  app.post("/api/settings/services", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const parsed = insertApiServiceSettingsSchema.parse({ ...req.body, userId: req.user.id });
      const setting = await storage.createApiServiceSetting(parsed);
      res.json(setting);
    } catch (error) {
      console.error("API service validation error:", error);
      if (error instanceof Error) {
        res.status(400).json({ message: "Invalid service setting data", details: error.message });
      } else {
        res.status(400).json({ message: "Invalid service setting data" });
      }
    }
  });

  app.put("/api/settings/services/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const setting = await storage.updateApiServiceSetting(req.params.id, req.body);
      res.json(setting);
    } catch (error) {
      res.status(400).json({ message: "Failed to update service setting" });
    }
  });

  app.delete("/api/settings/services/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      await storage.deleteApiServiceSetting(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete service setting" });
    }
  });

  // Email Discovery API route (new approach)
  app.post("/api/discover-emails", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { domain, companyId, filters } = req.body;
      
      // Support both domain search and people search
      if (!domain && !filters) {
        return res.status(400).json({ message: "Either domain or search filters are required" });
      }

      // Determine search type and required credits
      const isCompanySearch = !!domain;
      const requiredCredits = isCompanySearch ? 2 : 1; // Company searches cost 2 credits, individual searches cost 1
      
      // Check user credits
      const userId = req.user!.id;
      const userCredits = await storage.getUserCredits(userId);
      
      if (userCredits < requiredCredits) {
        return res.status(402).json({ 
          message: "Insufficient credits", 
          requiredCredits, 
          availableCredits: userCredits,
          searchType: isCompanySearch ? 'company_search' : 'individual_search'
        });
      }

      // Get enabled API service settings from admin configuration
      const serviceSettings = await storage.getAdminApiServiceSettings();
      const enabledServices = serviceSettings.filter(s => s.isEnabled);

      if (enabledServices.length === 0) {
        return res.status(400).json({ 
          message: "No API services enabled. Please configure API services in Settings." 
        });
      }

      // Use external API services for email discovery
      const discoveryManager = new EmailDiscoveryManager();
      let results;
      
      if (domain) {
        // Domain-based search - convert to filter format
        results = await discoveryManager.discoverEmailsWithFilters({ company_domain: domain }, enabledServices);
      } else if (filters) {
        // People search with filters
        results = await discoveryManager.discoverEmailsWithFilters(filters, enabledServices);
      } else {
        return res.status(400).json({ message: "Invalid search parameters" });
      }

      // Combine results from all services
      const allContacts: any[] = [];
      let totalRequestsUsed = 0;
      let errors: string[] = [];

      for (const result of results) {
        totalRequestsUsed += result.requestsUsed;
        if (result.success) {
          allContacts.push(...result.contacts.map(contact => ({
            ...contact,
            companyId: companyId || 'people-search',
            source: `${result.source} API`,
            // If this was a domain search, override any company domain info with the search domain
            ...(domain && { 
              companyDomain: domain,
              companyUrl: `https://${domain}`
            })
          })));
        } else if (result.error) {
          errors.push(`${result.source}: ${result.error}`);
        }
      }

      // Remove duplicate emails
      const uniqueContacts = allContacts.filter((contact, index, self) =>
        index === self.findIndex(c => c.email === contact.email)
      );

      // Crawler fallback disabled
      // if (uniqueContacts.length === 0 && domain) {
      //   console.log(`No contacts found via API for domain ${domain}, triggering crawler fallback...`);
      //   // ... crawler code disabled ...
      // }

      // Save discovered contacts to database
      let savedCompanyId = companyId;
      if (domain && uniqueContacts.length > 0) {
        // Create or find company record for this domain
        let company = await storage.getCompanyByDomain(domain);
        
        if (!company) {
          // Extract company name from domain if available
          const companyName = uniqueContacts[0]?.companyName || 
                            domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1);
          
          company = await storage.createCompany({
            userId: userId,
            name: companyName,
            domain: domain,
            website: `https://${domain}`,
            description: `Auto-created from email discovery`,
          });
          console.log(`Created company record for ${domain}: ${company.id}`);
        }
        
        savedCompanyId = company.id;
        
        // Save all discovered contacts to database
        const contactsToSave = uniqueContacts.map(contact => ({
          companyId: company.id,
          email: contact.email,
          name: contact.name || contact.fullName || null,
          title: contact.title || contact.position || null,
          department: contact.department || null,
          phone: contact.phone || contact.phoneNumber || null,
          linkedinUrl: contact.linkedinUrl || contact.linkedin || null,
          source: contact.source || 'API Discovery',
          isVerified: contact.confidence === 'high' || contact.verified === true || false,
          status: 'discovered',
        }));
        
        try {
          const savedContacts = await storage.createContacts(contactsToSave);
          console.log(`Saved ${savedContacts.length} contacts to database for company ${company.name}`);
          
          // Update company contact count
          const allCompanyContacts = await storage.getContactsByCompany(company.id);
          await storage.updateCompany(company.id, {
            contactCount: allCompanyContacts.length,
            lastCrawledAt: new Date(),
          });
        } catch (saveError) {
          console.error('Error saving contacts to database:', saveError);
          // Continue execution - don't fail the entire request
        }
      }

      // Deduct credits and record usage
      const searchDescription = domain ? 
        `Company search for ${domain}` : 
        `Individual search with filters`;
      
      await storage.consumeCredits(userId, requiredCredits, isCompanySearch ? 'company_search' : 'individual_search', searchDescription, savedCompanyId);

      // Update API usage tracking
      for (const service of enabledServices) {
        const serviceResult = results.find(r => r.source === service.serviceName);
        if (serviceResult) {
          const currentRequests = service.requestsUsed || 0;
          await storage.updateApiServiceSetting(service.id, {
            requestsUsed: currentRequests + serviceResult.requestsUsed,
            lastUsedAt: new Date()
          });
        }
      }

      // Save search to history
      try {
        await storage.createEmailDiscoveryHistory({
          userId: userId,
          searchType: domain ? 'domain' : 'people',
          searchParams: domain ? { domain } : filters,
          emailsFound: uniqueContacts.length,
          servicesUsed: results.map(r => r.source),
          results: uniqueContacts,
          creditsUsed: requiredCredits
        });
      } catch (historyError) {
        console.error('Error saving search history:', historyError);
        // Don't fail the request if history saving fails
      }

      res.json({
        status: "completed",
        emails: uniqueContacts,
        emailsFound: uniqueContacts.length,
        servicesUsed: results.map(r => r.source),
        requestsUsed: totalRequestsUsed,
        creditsUsed: requiredCredits,
        remainingCredits: userCredits - requiredCredits,
        errors: errors.length > 0 ? errors : undefined
      });

    } catch (error) {
      console.error("Email discovery error:", error);
      res.status(500).json({ message: "Failed to discover emails" });
    }
  });

  // Analytics routes
  app.get("/api/stats", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.id;
      const stats = await storage.getStats(userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Account Management routes
  app.get("/api/account/profile", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Remove sensitive information
      const { password, ...userProfile } = user;
      res.json(userProfile);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put("/api/account/profile", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const updates = req.body;
      delete updates.password; // Don't allow password changes through this endpoint
      delete updates.role; // Don't allow role changes
      delete updates.id; // Don't allow ID changes
      
      const updatedUser = await storage.updateUser(req.user!.id, updates);
      const { password, ...userProfile } = updatedUser;
      res.json(userProfile);
    } catch (error) {
      console.error('Error updating user profile:', error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.put("/api/account/password", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { currentPassword, newPassword, confirmPassword } = req.body;
      
      if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({ message: "All password fields are required" });
      }
      
      if (newPassword !== confirmPassword) {
        return res.status(400).json({ message: "New passwords do not match" });
      }
      
      if (newPassword.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters long" });
      }
      
      // Get current user to verify current password
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify current password
      const bcrypt = require('bcrypt');
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      
      // Update password
      await storage.updateUser(req.user!.id, { password: hashedNewPassword });
      
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error('Error changing password:', error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  app.get("/api/account/credits", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const credits = await storage.getUserCredits(req.user!.id);
      const user = await storage.getUser(req.user!.id);
      res.json({
        credits,
        creditThreshold: user?.creditThreshold || 20,
        subscriptionPlan: user?.subscriptionPlan || 'free'
      });
    } catch (error) {
      console.error('Error fetching user credits:', error);
      res.status(500).json({ message: "Failed to fetch credits" });
    }
  });

  app.get("/api/account/subscription", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const subscription = await storage.getUserSubscription(req.user!.id);
      res.json(subscription);
    } catch (error) {
      console.error('Error fetching subscription:', error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.get("/api/account/credit-usage/daily/:period?", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const period = req.params.period as '7d' | '30d' | '90d' || '30d';
      const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
      const usage = await storage.getDailyCreditUsage(req.user!.id, days);
      res.json(usage);
    } catch (error) {
      console.error('Error fetching daily credit usage:', error);
      res.status(500).json({ message: "Failed to fetch usage data" });
    }
  });

  app.get("/api/account/credit-usage/recent", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const usage = await storage.getCreditUsage(req.user!.id, 50);
      res.json(usage);
    } catch (error) {
      console.error('Error fetching recent credit usage:', error);
      res.status(500).json({ message: "Failed to fetch usage data" });
    }
  });

  app.get("/api/account/credit-transactions", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const transactions = await storage.getCreditTransactions(req.user!.id, 50);
      res.json(transactions);
    } catch (error) {
      console.error('Error fetching credit transactions:', error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.get("/api/subscription-plans", async (req, res) => {
    try {
      const plans = await storage.getSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error('Error fetching subscription plans:', error);
      res.status(500).json({ message: "Failed to fetch subscription plans" });
    }
  });

  app.get("/api/account/billing-history", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const billingHistory = await storage.getBillingHistory(req.user!.id);
      res.json(billingHistory);
    } catch (error) {
      console.error('Error fetching billing history:', error);
      res.status(500).json({ message: "Failed to fetch billing history" });
    }
  });

  app.get("/api/account/preferences", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const preferences = await storage.getUserPreferences(req.user!.id);
      res.json(preferences || {
        lowCreditNotification: true,
        lowCreditThreshold: 20,
        emailNotifications: true,
        marketingEmails: false,
        timezone: 'UTC',
        language: 'en',
        theme: 'system'
      });
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      res.status(500).json({ message: "Failed to fetch preferences" });
    }
  });

  app.put("/api/account/preferences", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const preferences = await storage.createOrUpdateUserPreferences(req.user!.id, req.body);
      res.json(preferences);
    } catch (error) {
      console.error('Error updating user preferences:', error);
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  app.put("/api/account/billing-settings", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { autoRefill, creditThreshold } = req.body;
      const updatedUser = await storage.updateUser(req.user!.id, {
        autoRefill: autoRefill,
        creditThreshold: creditThreshold
      });
      const { password, ...userProfile } = updatedUser;
      res.json(userProfile);
    } catch (error) {
      console.error('Error updating billing settings:', error);
      res.status(500).json({ message: "Failed to update billing settings" });
    }
  });

  // Stripe: Create checkout session for subscription
  app.post("/api/account/subscription/create-checkout", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { planName, billingCycle } = req.body;
      
      // Get plan details
      const plans = await storage.getSubscriptionPlans();
      const selectedPlan = plans.find(p => p.name === planName && p.billingCycle === billingCycle);
      
      if (!selectedPlan) {
        return res.status(400).json({ message: "Invalid subscription plan" });
      }

      // Get or create Stripe customer
      const user = await storage.getUser(req.user!.id);
      let stripeCustomerId = user?.stripeCustomerId;
      
      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: user?.email,
          metadata: {
            userId: req.user!.id,
            username: user?.username || ''
          }
        });
        stripeCustomerId = customer.id;
        
        // Save Stripe customer ID
        await storage.updateUser(req.user!.id, {
          stripeCustomerId: stripeCustomerId
        });
      }

      // Create Stripe Price if not exists (in production, create these via Stripe Dashboard)
      const priceAmount = Math.round(selectedPlan.price * 100); // Convert to cents
      const interval = billingCycle === 'yearly' ? 'year' : 'month';

      // Create checkout session for card payments only (PayPal is handled separately)
      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        payment_method_types: ['card'],
        billing_address_collection: 'required',
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: selectedPlan.displayName,
              description: `${selectedPlan.creditsPerMonth} credits per ${billingCycle === 'yearly' ? 'year' : 'month'}`,
            },
            unit_amount: priceAmount,
            recurring: {
              interval: interval,
            },
          },
          quantity: 1,
        }],
        mode: 'subscription',
        success_url: `${req.protocol}://${req.get('host')}/account?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.protocol}://${req.get('host')}/account`,
        metadata: {
          userId: req.user!.id,
          planName: selectedPlan.name,
          billingCycle: billingCycle
        }
      });

      res.json({ 
        sessionUrl: session.url,
        sessionId: session.id 
      });
    } catch (error) {
      console.error('Error creating checkout session:', error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  // Stripe: Handle successful subscription
  app.post("/api/account/subscription/confirm", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { sessionId } = req.body;
      
      // Retrieve the checkout session
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      if (session.payment_status === 'paid') {
        const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
        
        // Update user subscription in database
        await storage.updateUser(req.user!.id, {
          subscriptionId: subscription.id,
          subscriptionPlan: session.metadata?.planName || 'basic',
          billingCycle: session.metadata?.billingCycle || 'monthly',
          subscriptionStatus: 'active',
          subscriptionEndsAt: new Date(subscription.current_period_end * 1000)
        });

        res.json({ success: true, subscription });
      } else {
        res.status(400).json({ message: "Payment not completed" });
      }
    } catch (error) {
      console.error('Error confirming subscription:', error);
      res.status(500).json({ message: "Failed to confirm subscription" });
    }
  });

  // Stripe: Cancel subscription
  app.post("/api/account/subscription/cancel", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      
      if (!user?.subscriptionId) {
        return res.status(400).json({ message: "No active subscription found" });
      }

      // Cancel at period end to honor billing cycle
      const subscription = await stripe.subscriptions.update(user.subscriptionId, {
        cancel_at_period_end: true
      });

      // Update user subscription status
      await storage.updateUser(req.user!.id, {
        subscriptionStatus: 'cancelled'
      });

      res.json({ 
        success: true,
        message: "Subscription will cancel at the end of the current billing period",
        endsAt: new Date(subscription.current_period_end * 1000)
      });
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      res.status(500).json({ message: "Failed to cancel subscription" });
    }
  });

  // Stripe webhook handler
  app.post("/api/webhooks/stripe", async (req, res) => {
    const sig = req.headers['stripe-signature'] as string;
    
    let event;
    try {
      // In production, set STRIPE_WEBHOOK_SECRET in environment
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (webhookSecret) {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } else {
        // For development - just parse the event directly
        event = req.body;
      }
    } catch (err: any) {
      console.log(`Webhook signature verification failed.`, err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      // Handle the event
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          const subscription = event.data.object;
          const userId = subscription.metadata?.userId;
          
          if (userId) {
            await storage.updateUser(userId, {
              subscriptionId: subscription.id,
              subscriptionStatus: subscription.status,
              subscriptionEndsAt: new Date(subscription.current_period_end * 1000)
            });
            
            // Add credits based on plan
            const planName = subscription.metadata?.planName || 'basic';
            const plans = await storage.getSubscriptionPlans();
            const plan = plans.find(p => p.name === planName);
            
            if (plan && subscription.status === 'active') {
              await storage.updateUser(userId, {
                credits: plan.creditsPerMonth
              });
            }
            
            console.log(`Subscription ${subscription.status} for user ${userId}`);
          }
          break;

        case 'customer.subscription.deleted':
          const deletedSubscription = event.data.object;
          const deletedUserId = deletedSubscription.metadata?.userId;
          
          if (deletedUserId) {
            await storage.updateUser(deletedUserId, {
              subscriptionStatus: 'cancelled',
              subscriptionPlan: 'free'
            });
            console.log(`Subscription cancelled for user ${deletedUserId}`);
          }
          break;

        case 'invoice.payment_succeeded':
          const invoice = event.data.object;
          if (invoice.subscription) {
            const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
            const userId = subscription.metadata?.userId;
            
            if (userId) {
              // Renew credits on successful payment
              const planName = subscription.metadata?.planName || 'basic';
              const plans = await storage.getSubscriptionPlans();
              const plan = plans.find(p => p.name === planName);
              
              if (plan) {
                await storage.updateUser(userId, {
                  credits: plan.creditsPerMonth,
                  subscriptionStatus: 'active'
                });
                console.log(`Credits renewed for user ${userId}`);
              }
            }
          }
          break;

        case 'invoice.payment_failed':
          const failedInvoice = event.data.object;
          if (failedInvoice.subscription) {
            const subscription = await stripe.subscriptions.retrieve(failedInvoice.subscription);
            const userId = subscription.metadata?.userId;
            
            if (userId) {
              await storage.updateUser(userId, {
                subscriptionStatus: 'past_due'
              });
              console.log(`Payment failed for user ${userId}`);
            }
          }
          break;

        default:
          console.log(`Unhandled event type ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Webhook processing error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  });

  // Payment method management
  app.post("/api/account/payment-method/setup", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ message: "No Stripe customer found" });
      }

      // Create setup intent for adding payment method
      const setupIntent = await stripe.setupIntents.create({
        customer: user.stripeCustomerId,
        payment_method_types: ['card'],
      });

      res.json({ 
        clientSecret: setupIntent.client_secret,
        setupIntentId: setupIntent.id 
      });
    } catch (error) {
      console.error('Error creating setup intent:', error);
      res.status(500).json({ message: "Failed to create payment method setup" });
    }
  });

  app.get("/api/account/payment-methods", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      
      if (!user?.stripeCustomerId) {
        return res.json([]);
      }

      // Get customer's payment methods
      const paymentMethods = await stripe.paymentMethods.list({
        customer: user.stripeCustomerId,
        type: 'card',
      });

      res.json(paymentMethods.data);
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      res.status(500).json({ message: "Failed to fetch payment methods" });
    }
  });

  app.delete("/api/account/payment-method/:paymentMethodId", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { paymentMethodId } = req.params;
      
      await stripe.paymentMethods.detach(paymentMethodId);
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing payment method:', error);
      res.status(500).json({ message: "Failed to remove payment method" });
    }
  });

  // PayPal: Create order for subscription
  app.post("/api/account/subscription/paypal-checkout", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { planName, billingCycle } = req.body;
      
      if (!paypalService.isConfigured()) {
        return res.status(503).json({ message: "PayPal payments are not configured. Please contact support." });
      }

      const plans = await storage.getSubscriptionPlans();
      const selectedPlan = plans.find(p => p.name === planName && p.billingCycle === billingCycle);
      
      if (!selectedPlan) {
        return res.status(400).json({ message: "Invalid subscription plan" });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      
      const { orderId, approvalUrl } = await paypalService.createOrder({
        amount: selectedPlan.price.toString(),
        currency: 'USD',
        description: `${selectedPlan.displayName} - ${selectedPlan.creditsPerMonth} credits per ${billingCycle === 'yearly' ? 'year' : 'month'}`,
        returnUrl: `${baseUrl}/account?paypal_order_id=${encodeURIComponent('ORDER_ID_PLACEHOLDER')}&plan=${planName}&cycle=${billingCycle}`,
        cancelUrl: `${baseUrl}/account?paypal_cancelled=true`,
        metadata: {
          userId: req.user!.id,
          planName: selectedPlan.name,
          billingCycle: billingCycle,
        }
      });

      const actualReturnUrl = `${baseUrl}/account?paypal_order_id=${orderId}&plan=${planName}&cycle=${billingCycle}`;

      res.json({
        orderId,
        approvalUrl,
        returnUrl: actualReturnUrl
      });
    } catch (error) {
      console.error('Error creating PayPal checkout:', error);
      res.status(500).json({ message: "Failed to create PayPal payment" });
    }
  });

  // PayPal: Capture payment after approval
  app.post("/api/account/subscription/paypal-capture", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { orderId, planName, billingCycle } = req.body;
      
      if (!paypalService.isConfigured()) {
        return res.status(503).json({ message: "PayPal payments are not configured" });
      }

      const captureResult = await paypalService.captureOrder(orderId);
      
      if (captureResult.status === 'COMPLETED') {
        const plans = await storage.getSubscriptionPlans();
        const plan = plans.find(p => p.name === planName);
        
        if (plan) {
          const periodEnd = billingCycle === 'yearly' 
            ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

          await storage.updateUser(req.user!.id, {
            subscriptionPlan: planName,
            billingCycle: billingCycle,
            subscriptionStatus: 'active',
            subscriptionEndsAt: periodEnd,
            credits: plan.creditsPerMonth
          });

          res.json({ 
            success: true, 
            message: 'Payment successful! Your subscription has been activated.',
            captureId: captureResult.purchase_units[0]?.payments?.captures[0]?.id
          });
        } else {
          res.status(400).json({ message: "Plan not found" });
        }
      } else {
        res.status(400).json({ message: `Payment not completed. Status: ${captureResult.status}` });
      }
    } catch (error) {
      console.error('Error capturing PayPal payment:', error);
      res.status(500).json({ message: "Failed to capture PayPal payment" });
    }
  });

  // Coinbase Commerce: Create crypto payment charge for subscription
  app.post("/api/account/subscription/crypto-checkout", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { planName, billingCycle } = req.body;
      
      if (!process.env.COINBASE_COMMERCE_API_KEY) {
        return res.status(503).json({ message: "Crypto payments are not configured. Please contact support." });
      }

      const plans = await storage.getSubscriptionPlans();
      const selectedPlan = plans.find(p => p.name === planName && p.billingCycle === billingCycle);
      
      if (!selectedPlan) {
        return res.status(400).json({ message: "Invalid subscription plan" });
      }

      const user = await storage.getUser(req.user!.id);

      const chargeData = {
        name: selectedPlan.displayName,
        description: `${selectedPlan.creditsPerMonth} credits per ${billingCycle === 'yearly' ? 'year' : 'month'} - EasyLeadFlow Subscription`,
        pricing_type: 'fixed_price',
        local_price: {
          amount: selectedPlan.price.toString(),
          currency: 'USD'
        },
        metadata: {
          userId: req.user!.id,
          planName: selectedPlan.name,
          billingCycle: billingCycle,
          userEmail: user?.email || ''
        },
        redirect_url: `${req.protocol}://${req.get('host')}/account?crypto_success=true`,
        cancel_url: `${req.protocol}://${req.get('host')}/account?crypto_cancelled=true`
      };

      const response = await fetch('https://api.commerce.coinbase.com/charges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CC-Api-Key': process.env.COINBASE_COMMERCE_API_KEY,
          'X-CC-Version': '2018-03-22'
        },
        body: JSON.stringify(chargeData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Coinbase Commerce error:', errorData);
        throw new Error('Failed to create crypto charge');
      }

      const charge = await response.json();
      
      res.json({
        hostedUrl: charge.data.hosted_url,
        chargeId: charge.data.id,
        expiresAt: charge.data.expires_at,
        addresses: charge.data.addresses,
        pricing: charge.data.pricing
      });
    } catch (error) {
      console.error('Error creating crypto checkout:', error);
      res.status(500).json({ message: "Failed to create crypto payment" });
    }
  });

  // Coinbase Commerce: Webhook handler for crypto payment confirmations
  app.post("/api/webhooks/coinbase", express.raw({ type: 'application/json' }), async (req, res) => {
    try {
      const signature = req.headers['x-cc-webhook-signature'];
      const webhookSecret = process.env.COINBASE_COMMERCE_WEBHOOK_SECRET;
      
      if (!webhookSecret) {
        console.warn('Coinbase webhook secret not configured');
        return res.status(200).json({ received: true });
      }

      const event = JSON.parse(req.body.toString());
      
      switch (event.type) {
        case 'charge:confirmed':
        case 'charge:completed':
          const chargeData = event.data;
          const metadata = chargeData.metadata;
          
          if (metadata?.userId && metadata?.planName) {
            const plans = await storage.getSubscriptionPlans();
            const plan = plans.find(p => p.name === metadata.planName);
            
            if (plan) {
              const billingCycle = metadata.billingCycle || 'monthly';
              const periodEnd = billingCycle === 'yearly' 
                ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
                : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

              await storage.updateUser(metadata.userId, {
                subscriptionPlan: metadata.planName,
                billingCycle: billingCycle,
                subscriptionStatus: 'active',
                subscriptionEndsAt: periodEnd,
                credits: plan.creditsPerMonth
              });
              
              console.log(`Crypto payment confirmed for user ${metadata.userId}, plan: ${metadata.planName}`);
            }
          }
          break;
          
        case 'charge:failed':
        case 'charge:expired':
          console.log(`Crypto charge ${event.type}: ${event.data.id}`);
          break;
          
        default:
          console.log(`Unhandled Coinbase event: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Coinbase webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  });

  // Get available payment methods info
  app.get("/api/payment-methods/available", async (req, res) => {
    res.json({
      card: { enabled: true, name: 'Credit/Debit Card' },
      paypal: { enabled: paypalService.isConfigured(), name: 'PayPal' },
      crypto: { 
        enabled: !!process.env.COINBASE_COMMERCE_API_KEY, 
        name: 'Cryptocurrency',
        currencies: ['BTC', 'ETH', 'USDC', 'DAI', 'LTC', 'BCH', 'DOGE', 'SHIB']
      }
    });
  });

  // User Management routes (Admin only)
  app.get("/api/users", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const users = await storage.getUsersWithSubscriptionInfo();
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { username, role } = req.body;
      if (!username || !role) {
        return res.status(400).json({ message: "Username and role are required" });
      }
      
      // Generate a default password (in a real app, this should be sent to the user via email)
      const defaultPassword = "temppassword123";
      
      const newUser = await storage.createUser({
        username,
        password: defaultPassword, // In production, this should be hashed
        role,
        isActive: true
      });
      
      res.json(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(400).json({ message: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const user = await storage.updateUser(id, updates);
      res.json(user);
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(400).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      
      // Prevent admin from deleting themselves
      if (req.user?.id === id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      await storage.deleteUser(id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Enhanced user management endpoints
  app.post("/api/users/:id/reset-password", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters long" });
      }
      
      await storage.resetUserPassword(id, newPassword);
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error('Error resetting password:', error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  app.patch("/api/users/:id/status", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const { isActive } = req.body;
      
      // Prevent admin from deactivating themselves
      if (req.user?.id === id && !isActive) {
        return res.status(400).json({ message: "Cannot deactivate your own account" });
      }
      
      const updatedUser = await storage.updateUserStatus(id, isActive);
      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user status:', error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  app.get("/api/users/:id/activity", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const stats = await storage.getUserActivityStats(id);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching user activity:', error);
      res.status(500).json({ message: "Failed to fetch user activity" });
    }
  });

  // Admin routes for subscription plan management
  app.post("/api/admin/subscription-plans", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const planData = req.body;
      const plan = await storage.createSubscriptionPlan(planData);
      res.status(201).json(plan);
    } catch (error) {
      console.error('Error creating subscription plan:', error);
      res.status(400).json({ message: "Failed to create subscription plan" });
    }
  });

  app.get("/api/admin/subscription-plans/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const plan = await storage.getSubscriptionPlanById(id);
      if (!plan) {
        return res.status(404).json({ message: "Subscription plan not found" });
      }
      res.json(plan);
    } catch (error) {
      console.error('Error fetching subscription plan:', error);
      res.status(500).json({ message: "Failed to fetch subscription plan" });
    }
  });

  app.put("/api/admin/subscription-plans/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const plan = await storage.updateSubscriptionPlan(id, updates);
      res.json(plan);
    } catch (error) {
      console.error('Error updating subscription plan:', error);
      res.status(400).json({ message: "Failed to update subscription plan" });
    }
  });

  app.delete("/api/admin/subscription-plans/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSubscriptionPlan(id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting subscription plan:', error);
      res.status(500).json({ message: "Failed to delete subscription plan" });
    }
  });

  // Lead Finder AI routes
  app.get("/api/lead-finder/config", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const config = await storage.getLeadFinderConfig(req.user.id);
      res.json(config || {
        userId: req.user.id,
        attributes: {},
        customAttributes: []
      });
    } catch (error) {
      console.error('Error fetching lead finder config:', error);
      res.status(500).json({ message: "Failed to fetch configuration" });
    }
  });

  app.post("/api/lead-finder/config", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const config = await storage.createOrUpdateLeadFinderConfig(req.user.id, req.body);
      res.json(config);
    } catch (error) {
      console.error('Error saving lead finder config:', error);
      res.status(500).json({ message: "Failed to save configuration" });
    }
  });

  // Test Odoo connection with user-provided credentials
  app.post("/api/integrations/test-odoo", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { url, database, username, apiKey } = req.body;
      
      if (!url || !database || !username || !apiKey) {
        return res.json({
          status: 'error',
          message: 'All fields are required: URL, database, username, and API key'
        });
      }

      const { OdooService } = await import('./services/odoo');
      const odooService = new OdooService({
        url,
        database,
        username,
        apiKey
      });

      try {
        const authResult = await odooService['authenticate']();
        
        if (authResult && authResult.uid) {
          return res.json({
            status: 'connected',
            message: `Successfully connected to Odoo database "${database}"`,
            database,
            username
          });
        } else {
          return res.json({
            status: 'error',
            message: 'Odoo authentication failed - invalid credentials'
          });
        }
      } catch (authError: any) {
        return res.json({
          status: 'error',
          message: 'Connection failed',
          error: authError.message
        });
      }
    } catch (error: any) {
      return res.json({
        status: 'error',
        message: error.message || 'Failed to test Odoo connection'
      });
    }
  });

  // Test Salesforce connection
  app.post("/api/integrations/test-salesforce", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { instanceUrl, accessToken } = req.body;
      
      if (!instanceUrl || !accessToken) {
        return res.json({
          status: 'error',
          message: 'Instance URL and access token are required'
        });
      }

      // Test connection by fetching org info
      const response = await fetch(`${instanceUrl}/services/data/v59.0/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        return res.json({
          status: 'connected',
          message: 'Successfully connected to Salesforce',
          instanceUrl
        });
      } else {
        const errorData = await response.json();
        return res.json({
          status: 'error',
          message: 'Salesforce authentication failed',
          error: errorData.message || 'Invalid credentials'
        });
      }
    } catch (error: any) {
      return res.json({
        status: 'error',
        message: 'Connection failed',
        error: error.message
      });
    }
  });

  // Test HubSpot connection
  app.post("/api/integrations/test-hubspot", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { accessToken } = req.body;
      
      if (!accessToken) {
        return res.json({
          status: 'error',
          message: 'Access token is required'
        });
      }

      // Test connection by fetching account info
      const response = await fetch('https://api.hubapi.com/crm/v3/objects/contacts?limit=1', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        return res.json({
          status: 'connected',
          message: 'Successfully connected to HubSpot'
        });
      } else {
        const errorData = await response.json();
        return res.json({
          status: 'error',
          message: 'HubSpot authentication failed',
          error: errorData.message || 'Invalid access token'
        });
      }
    } catch (error: any) {
      return res.json({
        status: 'error',
        message: 'Connection failed',
        error: error.message
      });
    }
  });

  // Check Odoo connection status
  app.get("/api/lead-finder/odoo-status", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      // Check if user has enabled Odoo in their settings
      const userSettings = await storage.getApiServiceSettingsByUser(req.user.id);
      const odooSetting = userSettings?.find(s => s.serviceName === 'odoo');
      
      // If user hasn't enabled Odoo, return disabled status
      if (!odooSetting?.isEnabled) {
        return res.json({
          status: 'disabled',
          message: 'Odoo integration not enabled. Enable it in Integrations to check for duplicates.',
          configured: false,
          userEnabled: false
        });
      }

      // Get user-configured Odoo settings
      const odooSettings = odooSetting.settings as any;
      const odooUrl = odooSettings?.url;
      const odooDb = odooSettings?.database;
      const odooUsername = odooSettings?.username;
      const odooApiKey = odooSettings?.apiKey;

      if (!odooUrl || !odooDb || !odooUsername || !odooApiKey) {
        return res.json({
          status: 'not_configured',
          message: 'Odoo connection details not fully configured. Please update in Integrations.',
          configured: false,
          userEnabled: true
        });
      }

      // Try to authenticate with Odoo
      const { OdooService } = await import('./services/odoo');
      const odooService = new OdooService({
        url: odooUrl,
        database: odooDb,
        username: odooUsername,
        apiKey: odooApiKey
      });

      try {
        const authResult = await odooService['authenticate']();
        
        if (authResult && authResult.uid) {
          return res.json({
            status: 'connected',
            message: `Successfully connected to Odoo database "${odooDb}"`,
            configured: true,
            userEnabled: true,
            database: odooDb,
            url: odooUrl,
            username: odooUsername
          });
        } else {
          return res.json({
            status: 'error',
            message: 'Odoo authentication failed - no user ID returned',
            configured: true,
            userEnabled: true,
            database: odooDb,
            url: odooUrl
          });
        }
      } catch (authError: any) {
        return res.json({
          status: 'error',
          message: authError.message || 'Odoo authentication failed',
          configured: true,
          userEnabled: true,
          database: odooDb,
          url: odooUrl,
          error: authError.message
        });
      }
    } catch (error: any) {
      console.error('Error checking Odoo status:', error);
      return res.json({
        status: 'error',
        message: error.message || 'Failed to check Odoo status',
        configured: false
      });
    }
  });

  // Batch check domains in Odoo
  app.post("/api/lead-finder/check-odoo-batch", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { domains } = req.body;

      if (!Array.isArray(domains) || domains.length === 0) {
        return res.status(400).json({ message: "Domains array is required" });
      }

      // Get user-configured Odoo settings
      const userSettings = await storage.getApiServiceSettingsByUser(req.user.id);
      const odooSetting = userSettings?.find(s => s.serviceName === 'odoo');
      
      if (!odooSetting?.isEnabled) {
        return res.json({});
      }

      const odooSettings = odooSetting.settings as any;
      const odooUrl = odooSettings?.url;
      const odooDb = odooSettings?.database;
      const odooUsername = odooSettings?.username;
      const odooApiKey = odooSettings?.apiKey;

      if (!odooUrl || !odooDb || !odooUsername || !odooApiKey) {
        return res.json({});
      }

      const { OdooService } = await import('./services/odoo');
      const odooService = new OdooService({
        url: odooUrl,
        database: odooDb,
        username: odooUsername,
        apiKey: odooApiKey
      });

      const results = await odooService.checkDomainsExist(domains);
      res.json(results);
    } catch (error: any) {
      console.error('Error checking Odoo domains:', error);
      res.status(500).json({ message: error.message || "Failed to check domains in Odoo" });
    }
  });

  // Preview leads (LLM results without saving)
  app.post("/api/lead-finder/preview", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { count = 20, referenceUrl, description } = req.body;
      
      if (!referenceUrl) {
        return res.status(400).json({ message: "Reference company URL is required" });
      }

      // Get OpenRouter API settings
      const apiSettings = await storage.getApiServiceSetting(req.user.id, 'openrouter');
      if (!apiSettings || !apiSettings.apiKey) {
        return res.status(400).json({ message: "OpenRouter API key not configured" });
      }

      // Initialize OpenRouter service
      const model = (apiSettings.settings as any)?.model || "openai/gpt-4o-mini";
      const openrouter = new OpenRouterService(apiSettings.apiKey, model);

      // Build the custom prompt using reference URL and optional description
      const customPrompt = `Find companies similar to the company at: ${referenceUrl}
${description ? `\nAdditional criteria: ${description}` : ''}

Please analyze the reference company and find similar businesses based on their industry, business model, target market, and other relevant characteristics.`;

      console.log(`🔍 AI Lead Finder - Reference URL: ${referenceUrl}`);
      if (description) {
        console.log(`📝 Additional description: ${description}`);
      }

      // Generate recommendations using the custom prompt
      const result = await openrouter.generateLeadRecommendations({
        customPrompt,
        attributes: {} as any,
        customAttributes: [],
        keywords: [],
        count
      });

      let recommendations = result.recommendations || [];

      // Check against Odoo database if enabled and credentials are configured
      const odooSettings = await storage.getApiServiceSetting(req.user.id, 'odoo');
      const isOdooEnabled = odooSettings?.isEnabled || false;
      
      if (isOdooEnabled && process.env.ODOO_URL && process.env.ODOO_DATABASE && process.env.ODOO_USERNAME && process.env.ODOO_API_KEY) {
        console.log('🔍 Checking leads against Odoo database...');
        const { OdooService } = await import('./services/odoo');
        const odooService = new OdooService({
          url: process.env.ODOO_URL,
          database: process.env.ODOO_DATABASE,
          username: process.env.ODOO_USERNAME,
          apiKey: process.env.ODOO_API_KEY
        });

        try {
          const domains = recommendations.map((rec: any) => rec.domain);
          const odooChecks = await odooService.batchCheckDomains(domains);
          
          recommendations = recommendations.map((rec: any) => {
            const odooCheck = odooChecks.get(rec.domain);
            return {
              ...rec,
              odooCheck: odooCheck ? {
                existsInOdoo: odooCheck.existsInOdoo,
                partnerId: odooCheck.partnerId,
                partnerName: odooCheck.partnerName
              } : { existsInOdoo: false }
            };
          });

          const existingInOdoo = recommendations.filter((r: any) => r.odooCheck?.existsInOdoo).length;
          console.log(`✓ Odoo verification complete: ${existingInOdoo}/${recommendations.length} leads already exist in Odoo`);
        } catch (error) {
          console.error('Error checking Odoo database:', error);
          // Continue without Odoo check if it fails
        }
      } else if (!isOdooEnabled) {
        console.log('⚠️ Odoo integration disabled in settings, skipping verification');
      } else {
        console.log('⚠️ Odoo credentials not configured, skipping Odoo verification');
      }

      res.json({ 
        recommendations,
        count: recommendations.length 
      });
    } catch (error) {
      console.error('Error generating lead preview:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate lead preview" 
      });
    }
  });

  // Verify URL endpoint
  app.post("/api/lead-finder/verify-url", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { domain } = req.body;
      if (!domain) {
        return res.status(400).json({ message: "Domain is required" });
      }

      // Check HTTPS and accessibility
      const websiteCheck = await verificationService.verifyHttpsWebsite(domain);
      
      if (!websiteCheck.accessible) {
        return res.json({
          status: "invalid",
          message: "Domain is not accessible"
        });
      }

      // Check for parking page
      const isParked = await verificationService.checkDomainParking(domain, websiteCheck.content);
      
      if (isParked) {
        return res.json({
          status: "warning",
          message: "May be a parked domain or hosting provider page"
        });
      }

      // Check if HTTPS is enabled
      if (!websiteCheck.httpsEnabled) {
        return res.json({
          status: "warning",
          message: "Valid but no HTTPS (HTTP only)"
        });
      }

      return res.json({
        status: "valid",
        message: "Domain verified successfully"
      });
    } catch (error) {
      console.error('Error verifying URL:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to verify URL" 
      });
    }
  });

  app.post("/api/lead-finder/generate", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { count = 20, referenceUrl, description } = req.body;

      if (!referenceUrl) {
        return res.status(400).json({ message: "Reference company URL is required" });
      }

      // Check for sufficient credits (5 credits per batch)
      const hasCredits = await storage.hasEnoughCredits(req.user.id, 5);
      if (!hasCredits) {
        return res.status(402).json({ message: "Insufficient credits for lead generation" });
      }

      // Get OpenRouter API settings
      const apiSettings = await storage.getApiServiceSetting(req.user.id, 'openrouter');
      if (!apiSettings || !apiSettings.apiKey) {
        return res.status(400).json({ message: "OpenRouter API key not configured" });
      }

      // Initialize OpenRouter service
      const model = (apiSettings.settings as any)?.model || "openai/gpt-4o-mini";
      const openrouter = new OpenRouterService(apiSettings.apiKey, model);

      // Build the custom prompt using reference URL and optional description
      const customPrompt = `Find companies similar to the company at: ${referenceUrl}
${description ? `\nAdditional criteria: ${description}` : ''}

Please analyze the reference company and find similar businesses based on their industry, business model, target market, and other relevant characteristics.`;

      console.log(`🔍 AI Lead Finder - Reference URL: ${referenceUrl}`);
      if (description) {
        console.log(`📝 Additional description: ${description}`);
      }

      // Generate recommendations
      const result = await openrouter.generateLeadRecommendations({
        customPrompt,
        attributes: {} as any,
        customAttributes: [],
        keywords: [],
        count
      });

      // Verify recommendations
      let recommendations = result.recommendations || [];
      
      const verificationResults = await verificationService.batchVerifyRecommendations(
        recommendations.map((rec: any) => ({
          companyName: rec.name,
          domain: rec.domain
        }))
      );

      // Filter and store valid recommendations (confidence >= 60%, not parked)
      const validRecommendations = recommendations
        .filter((rec: any) => {
          const verification = verificationResults.get(rec.domain);
          return verification && verification.isValid && verification.confidence >= 60;
        })
        .map((rec: any) => {
          const verification = verificationResults.get(rec.domain);
          return {
            userId: req.user!.id,
            recommendedCompanyName: rec.name,
            recommendedDomain: rec.domain,
            industry: rec.industry,
            companySize: rec.companySize,
            location: rec.location,
            matchScore: rec.matchScore,
            matchingAttributes: rec.matchingAttributes,
            llmReasoning: rec.reason,
            verificationDetails: { confidence: verification?.confidence || 0, checks: verification?.checks },
            status: 'pending'
          };
        });

      // Save recommendations to database
      const savedRecommendations = await storage.createLeadRecommendations(validRecommendations);

      // Consume credits
      await storage.consumeCredits(
        req.user.id,
        5,
        'lead_generation',
        `Generated ${savedRecommendations.length} AI lead recommendations`
      );

      res.json({
        success: true,
        count: savedRecommendations.length,
        creditsUsed: 5,
        recommendations: savedRecommendations
      });
    } catch (error) {
      console.error('Error generating leads:', error);
      res.status(500).json({ message: "Failed to generate lead recommendations" });
    }
  });

  // Save selected preview leads
  app.post("/api/lead-finder/save-selected", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { leads } = req.body;

      if (!leads || !Array.isArray(leads) || leads.length === 0) {
        return res.status(400).json({ message: "No leads provided" });
      }

      // Check for sufficient credits (5 credits per batch)
      const hasCredits = await storage.hasEnoughCredits(req.user.id, 5);
      if (!hasCredits) {
        return res.status(402).json({ message: "Insufficient credits for lead generation" });
      }

      // Prepare leads for saving
      const leadsToSave = leads.map((lead: any) => ({
        userId: req.user!.id,
        recommendedCompanyName: lead.name,
        recommendedDomain: lead.domain,
        industry: lead.industry,
        companySize: lead.companySize,
        location: lead.location,
        matchScore: lead.matchScore,
        matchingAttributes: lead.matchingAttributes,
        llmReasoning: lead.reason,
        verificationDetails: lead.verificationMessage ? { message: lead.verificationMessage } : {},
        status: 'pending'
      }));

      // Save recommendations to database
      const savedRecommendations = await storage.createLeadRecommendations(leadsToSave);

      // Consume credits
      await storage.consumeCredits(
        req.user.id,
        5,
        'lead_generation',
        `Saved ${savedRecommendations.length} AI lead recommendations`
      );

      res.json({
        success: true,
        count: savedRecommendations.length,
        creditsUsed: 5,
        recommendations: savedRecommendations
      });
    } catch (error) {
      console.error('Error saving selected leads:', error);
      res.status(500).json({ message: "Failed to save selected leads" });
    }
  });

  app.get("/api/lead-finder/recommendations", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { status } = req.query;
      const recommendations = await storage.getLeadRecommendations(
        req.user.id,
        status as string | undefined
      );
      
      res.json(recommendations);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      res.status(500).json({ message: "Failed to fetch recommendations" });
    }
  });

  app.patch("/api/lead-finder/recommendations/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { id } = req.params;
      const { status, acceptedAsCompanyId } = req.body;

      const recommendation = await storage.getLeadRecommendation(id);
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }

      if (recommendation.userId !== req.user.id) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const updated = await storage.updateLeadRecommendation(id, {
        status,
        acceptedAsCompanyId
      });

      res.json(updated);
    } catch (error) {
      console.error('Error updating recommendation:', error);
      res.status(500).json({ message: "Failed to update recommendation" });
    }
  });

  app.delete("/api/lead-finder/recommendations/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { id } = req.params;

      const recommendation = await storage.getLeadRecommendation(id);
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }

      if (recommendation.userId !== req.user.id) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      await storage.deleteLeadRecommendation(id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting recommendation:', error);
      res.status(500).json({ message: "Failed to delete recommendation" });
    }
  });

  app.delete("/api/lead-finder/recommendations/bulk/pending", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      // Get all pending recommendations for this user
      const pendingRecs = await storage.getLeadRecommendations(req.user.id, "pending");
      
      // Delete them all
      for (const rec of pendingRecs) {
        await storage.deleteLeadRecommendation(rec.id);
      }

      res.json({ success: true, deleted: pendingRecs.length });
    } catch (error) {
      console.error('Error deleting pending recommendations:', error);
      res.status(500).json({ message: "Failed to delete pending recommendations" });
    }
  });

  // LinkedIn Finder - Post Search Route
  app.post("/api/linkedin/search-posts", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { keywords, limit = 20 } = req.body;

      if (!keywords) {
        return res.status(400).json({ message: "Keywords are required" });
      }

      // Get Harvest API service
      const { createHarvestService } = await import('./services/harvest');
      const harvestService = await createHarvestService(req.user.id);

      if (!harvestService) {
        return res.status(400).json({ message: "Harvest API not configured. Please add your API key in Settings." });
      }

      // Search posts using Harvest API
      const searchParams = {
        keywords,
        limit,
        page: 1
      };

      console.log('LinkedIn post search params:', searchParams);
      const searchResults = await harvestService.searchPosts(searchParams);

      // Extract unique companies from posts
      const companiesMap = new Map();
      
      if (searchResults.elements && Array.isArray(searchResults.elements)) {
        for (const post of searchResults.elements) {
          // Posts can have author company information
          if (post.author?.company) {
            const company = post.author.company;
            if (company.id && !companiesMap.has(company.id)) {
              companiesMap.set(company.id, {
                id: company.id,
                name: company.name,
                companyUrl: company.url,
                logo: company.logo,
                industries: company.industries,
                location: company.location,
                staffCount: company.staffCount,
                postContent: post.text || post.commentary,
                postUrl: post.url,
                postDate: post.publishedAt
              });
            }
          }
        }
      }

      const companies = Array.from(companiesMap.values());

      // Save search to history
      try {
        await storage.createLinkedinSearchHistory({
          userId: req.user.id,
          searchType: 'post',
          searchParams: { keywords, limit },
          resultsCount: companies.length,
          results: companies,
          creditsUsed: 0
        });
      } catch (historyError) {
        console.error('Failed to save search history:', historyError);
      }

      res.json({
        companies,
        total: companies.length,
        posts: searchResults.elements || []
      });
    } catch (error) {
      console.error('Error searching LinkedIn posts:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to search posts" 
      });
    }
  });

  // LinkedIn Finder - Company Search Route
  app.post("/api/linkedin/search", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { query, name, industry, location, employees_min, employees_max } = req.body;

      // Get Harvest API service
      const { createHarvestService } = await import('./services/harvest');
      const harvestService = await createHarvestService(req.user.id);

      if (!harvestService) {
        return res.status(400).json({ message: "Harvest API not configured. Please add your API key in Settings." });
      }

      // Build search query combining multiple fields
      const searchTerms: string[] = [];
      if (query) searchTerms.push(query);
      if (name) searchTerms.push(name);
      if (industry) searchTerms.push(industry);

      // Map common locations to LinkedIn geoIds for precise matching
      const locationGeoIdMap: Record<string, string> = {
        'hong kong': '102095699',
        'singapore': '102454443',
        'tokyo': '101174742',
        'beijing': '100909956',
        'shanghai': '102146328',
        'new york': '105080838',
        'san francisco': '102277331',
        'london': '102257491',
        'paris': '105015875',
        'sydney': '101452733',
      };

      // Build company size parameter (Harvest uses specific ranges)
      const companySizeRanges: string[] = [];
      const minEmp = employees_min ? parseInt(employees_min) : 0;
      const maxEmp = employees_max ? parseInt(employees_max) : Infinity;
      
      // Harvest API company size options: 1-10, 11-50, 51-200, 201-500, 501-1000, 1001-5000, 5001-10000, 10001+
      const sizeMap = [
        { range: '1-10', min: 1, max: 10 },
        { range: '11-50', min: 11, max: 50 },
        { range: '51-200', min: 51, max: 200 },
        { range: '201-500', min: 201, max: 500 },
        { range: '501-1000', min: 501, max: 1000 },
        { range: '1001-5000', min: 1001, max: 5000 },
        { range: '5001-10000', min: 5001, max: 10000 },
        { range: '10001+', min: 10001, max: Infinity },
      ];

      for (const size of sizeMap) {
        if ((minEmp <= size.min && maxEmp >= size.min) || 
            (minEmp <= size.max && maxEmp >= size.max) ||
            (minEmp >= size.min && maxEmp <= size.max)) {
          companySizeRanges.push(size.range);
        }
      }

      // Search companies using Harvest API
      const searchParams: any = {};
      if (searchTerms.length > 0) searchParams.search = searchTerms.join(' ');
      
      // Use geoId for precise location matching when available, fallback to text location
      if (location) {
        const normalizedLocation = location.toLowerCase().trim();
        const geoId = locationGeoIdMap[normalizedLocation];
        if (geoId) {
          searchParams.geoId = geoId;
          console.log(`Using geoId ${geoId} for location: ${location}`);
        } else {
          searchParams.location = location;
        }
      }
      
      if (companySizeRanges.length > 0) searchParams.companySize = companySizeRanges.join(',');
      searchParams.page = 1;

      console.log('LinkedIn search params:', searchParams);
      const searchResults = await harvestService.searchCompanies(searchParams);

      const results = searchResults.elements || [];
      
      // Save search to history
      try {
        await storage.createLinkedinSearchHistory({
          userId: req.user.id,
          searchType: 'company',
          searchParams: { query, name, industry, location, employees_min, employees_max },
          resultsCount: results.length,
          results: results,
          creditsUsed: 0
        });
      } catch (historyError) {
        console.error('Failed to save search history:', historyError);
      }

      res.json({
        results,
        total: searchResults.paging?.total || results.length || 0,
      });
    } catch (error) {
      console.error('Error searching LinkedIn companies:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to search companies" 
      });
    }
  });

  // Get LinkedIn Search History
  app.get("/api/linkedin/search-history", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const limit = parseInt(req.query.limit as string) || 50;
      const history = await storage.getLinkedinSearchHistory(req.user.id, limit);

      res.json({ history });
    } catch (error) {
      console.error('Error fetching search history:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch search history" 
      });
    }
  });

  // Delete LinkedIn Search History Item
  app.delete("/api/linkedin/search-history/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { id } = req.params;
      await storage.deleteLinkedinSearchHistory(id);

      res.json({ message: "Search history deleted successfully" });
    } catch (error) {
      console.error('Error deleting search history:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to delete search history" 
      });
    }
  });

  // Download LinkedIn Search Results as CSV
  app.get("/api/linkedin/search-history/:id/download", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { id } = req.params;
      const history = await storage.getLinkedinSearchHistory(req.user.id);
      const searchRecord = history.find(h => h.id === id);

      if (!searchRecord) {
        return res.status(404).json({ message: "Search history not found" });
      }

      // Convert results to CSV
      const results = searchRecord.results as any[];
      if (!results || results.length === 0) {
        return res.status(404).json({ message: "No results to download" });
      }

      // Build CSV headers dynamically based on available fields
      const headers = ['Name', 'Website', 'Industry', 'Size', 'Location', 'Tagline'];
      const csvRows = [headers.join(',')];

      for (const company of results) {
        const row = [
          company.name || '',
          company.website || company.companyUrl || '',
          company.industries || '',
          company.staffCount || '',
          company.location?.linkedinText || company.location || '',
          (company.tagline || company.postContent || '').replace(/,/g, ';')
        ];
        csvRows.push(row.map(field => `"${field}"`).join(','));
      }

      const csv = csvRows.join('\n');

      // Set headers for file download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="linkedin-search-${searchRecord.searchType}-${new Date(searchRecord.createdAt).toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error('Error downloading search results:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to download results" 
      });
    }
  });

  // Get Email Discovery History
  app.get("/api/email-discovery/history", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const limit = parseInt(req.query.limit as string) || 50;
      const history = await storage.getEmailDiscoveryHistory(req.user.id, limit);

      res.json({ history });
    } catch (error) {
      console.error('Error fetching email discovery history:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch search history" 
      });
    }
  });

  // Delete Email Discovery History Item
  app.delete("/api/email-discovery/history/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { id } = req.params;
      await storage.deleteEmailDiscoveryHistory(id);

      res.json({ message: "Search history deleted successfully" });
    } catch (error) {
      console.error('Error deleting email discovery history:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to delete search history" 
      });
    }
  });

  // Download Email Discovery Results as CSV
  app.get("/api/email-discovery/history/:id/download", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { id } = req.params;
      const history = await storage.getEmailDiscoveryHistory(req.user.id);
      const searchRecord = history.find(h => h.id === id);

      if (!searchRecord) {
        return res.status(404).json({ message: "Search history not found" });
      }

      // Convert results to CSV
      const results = searchRecord.results as any[];
      if (!results || results.length === 0) {
        return res.status(404).json({ message: "No results to download" });
      }

      // Build CSV headers for email contacts
      const headers = ['Name', 'Email', 'Title', 'Company', 'Phone', 'LinkedIn', 'Source'];
      const csvRows = [headers.join(',')];

      for (const contact of results) {
        const row = [
          contact.name || contact.fullName || '',
          contact.email || '',
          contact.title || contact.position || '',
          contact.companyName || contact.company || '',
          contact.phone || contact.phoneNumber || '',
          contact.linkedinUrl || contact.linkedin || '',
          contact.source || ''
        ];
        csvRows.push(row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','));
      }

      const csv = csvRows.join('\n');

      // Set headers for file download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="email-discovery-${searchRecord.searchType}-${new Date(searchRecord.createdAt).toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error('Error downloading email discovery results:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to download results" 
      });
    }
  });

  // ============================================
  // BLOG & CONTENT MANAGEMENT ROUTES (PUBLIC)
  // ============================================

  // Get all blog categories (public)
  app.get("/api/blog/categories", async (_req, res) => {
    try {
      const categories = await storage.getBlogCategories();
      res.json(categories);
    } catch (error) {
      console.error('Error fetching blog categories:', error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Get published blog posts (public)
  app.get("/api/blog/posts", async (req, res) => {
    try {
      const status = req.query.status as string || 'published';
      const posts = await storage.getBlogPosts(status);
      res.json(posts);
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  // Get featured blog posts (public)
  app.get("/api/blog/posts/featured", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 5;
      const posts = await storage.getFeaturedBlogPosts(limit);
      res.json(posts);
    } catch (error) {
      console.error('Error fetching featured posts:', error);
      res.status(500).json({ message: "Failed to fetch featured posts" });
    }
  });

  // Get blog post by slug (public)
  app.get("/api/blog/posts/slug/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const post = await storage.getBlogPostBySlug(slug);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      // Increment view count
      await storage.incrementBlogPostViews(post.id);
      res.json(post);
    } catch (error) {
      console.error('Error fetching blog post:', error);
      res.status(500).json({ message: "Failed to fetch post" });
    }
  });

  // Get blog posts by category (public)
  app.get("/api/blog/categories/:categoryId/posts", async (req, res) => {
    try {
      const { categoryId } = req.params;
      const posts = await storage.getBlogPostsByCategory(categoryId);
      res.json(posts);
    } catch (error) {
      console.error('Error fetching posts by category:', error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  // Get all glossary terms (public)
  app.get("/api/glossary", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const terms = await storage.getGlossaryTerms(category);
      res.json(terms);
    } catch (error) {
      console.error('Error fetching glossary terms:', error);
      res.status(500).json({ message: "Failed to fetch glossary terms" });
    }
  });

  // Get glossary term by slug (public)
  app.get("/api/glossary/slug/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const term = await storage.getGlossaryTermBySlug(slug);
      if (!term) {
        return res.status(404).json({ message: "Term not found" });
      }
      res.json(term);
    } catch (error) {
      console.error('Error fetching glossary term:', error);
      res.status(500).json({ message: "Failed to fetch term" });
    }
  });

  // Get all case studies (public)
  app.get("/api/case-studies", async (req, res) => {
    try {
      const status = req.query.status as string || 'published';
      const caseStudies = await storage.getCaseStudies(status);
      res.json(caseStudies);
    } catch (error) {
      console.error('Error fetching case studies:', error);
      res.status(500).json({ message: "Failed to fetch case studies" });
    }
  });

  // Get featured case studies (public)
  app.get("/api/case-studies/featured", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 3;
      const caseStudies = await storage.getFeaturedCaseStudies(limit);
      res.json(caseStudies);
    } catch (error) {
      console.error('Error fetching featured case studies:', error);
      res.status(500).json({ message: "Failed to fetch featured case studies" });
    }
  });

  // Get case study by slug (public)
  app.get("/api/case-studies/slug/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const caseStudy = await storage.getCaseStudyBySlug(slug);
      if (!caseStudy) {
        return res.status(404).json({ message: "Case study not found" });
      }
      res.json(caseStudy);
    } catch (error) {
      console.error('Error fetching case study:', error);
      res.status(500).json({ message: "Failed to fetch case study" });
    }
  });

  // Get all resources (public)
  app.get("/api/resources", async (req, res) => {
    try {
      const type = req.query.type as string | undefined;
      const category = req.query.category as string | undefined;
      const resourcesList = await storage.getResources(type, category);
      // Filter only published resources for public endpoint
      const publishedResources = resourcesList.filter(r => r.status === 'published');
      res.json(publishedResources);
    } catch (error) {
      console.error('Error fetching resources:', error);
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  // Get resource by slug (public)
  app.get("/api/resources/slug/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const resource = await storage.getResourceBySlug(slug);
      if (!resource || resource.status !== 'published') {
        return res.status(404).json({ message: "Resource not found" });
      }
      res.json(resource);
    } catch (error) {
      console.error('Error fetching resource:', error);
      res.status(500).json({ message: "Failed to fetch resource" });
    }
  });

  // Download resource (increment download count)
  app.post("/api/resources/:id/download", async (req, res) => {
    try {
      const { id } = req.params;
      const resource = await storage.getResource(id);
      if (!resource || resource.status !== 'published') {
        return res.status(404).json({ message: "Resource not found" });
      }
      await storage.incrementResourceDownloads(id);
      res.json({ fileUrl: resource.fileUrl, message: "Download tracked" });
    } catch (error) {
      console.error('Error downloading resource:', error);
      res.status(500).json({ message: "Failed to download resource" });
    }
  });

  // ============================================
  // BLOG & CONTENT MANAGEMENT ROUTES (ADMIN)
  // ============================================

  // Create blog category (admin only)
  app.post("/api/admin/blog/categories", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertBlogCategorySchema.parse(req.body);
      const category = await storage.createBlogCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      console.error('Error creating blog category:', error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Update blog category (admin only)
  app.patch("/api/admin/blog/categories/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const category = await storage.updateBlogCategory(id, req.body);
      res.json(category);
    } catch (error) {
      console.error('Error updating blog category:', error);
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  // Delete blog category (admin only)
  app.delete("/api/admin/blog/categories/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      await storage.deleteBlogCategory(id);
      res.json({ message: "Category deleted" });
    } catch (error) {
      console.error('Error deleting blog category:', error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // Get all blog posts (admin - includes drafts)
  app.get("/api/admin/blog/posts", authenticateUser, requireAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      const posts = await storage.getBlogPosts();
      res.json(posts);
    } catch (error) {
      console.error('Error fetching all blog posts:', error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  // Create blog post (admin only)
  app.post("/api/admin/blog/posts", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertBlogPostSchema.parse(req.body);
      const post = await storage.createBlogPost(validatedData);
      res.status(201).json(post);
    } catch (error) {
      console.error('Error creating blog post:', error);
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  // Update blog post (admin only)
  app.patch("/api/admin/blog/posts/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const post = await storage.updateBlogPost(id, req.body);
      res.json(post);
    } catch (error) {
      console.error('Error updating blog post:', error);
      res.status(500).json({ message: "Failed to update post" });
    }
  });

  // Delete blog post (admin only)
  app.delete("/api/admin/blog/posts/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      await storage.deleteBlogPost(id);
      res.json({ message: "Post deleted" });
    } catch (error) {
      console.error('Error deleting blog post:', error);
      res.status(500).json({ message: "Failed to delete post" });
    }
  });

  // Create glossary term (admin only)
  app.post("/api/admin/glossary", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertGlossaryTermSchema.parse(req.body);
      const term = await storage.createGlossaryTerm(validatedData);
      res.status(201).json(term);
    } catch (error) {
      console.error('Error creating glossary term:', error);
      res.status(500).json({ message: "Failed to create term" });
    }
  });

  // Update glossary term (admin only)
  app.patch("/api/admin/glossary/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const term = await storage.updateGlossaryTerm(id, req.body);
      res.json(term);
    } catch (error) {
      console.error('Error updating glossary term:', error);
      res.status(500).json({ message: "Failed to update term" });
    }
  });

  // Delete glossary term (admin only)
  app.delete("/api/admin/glossary/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      await storage.deleteGlossaryTerm(id);
      res.json({ message: "Term deleted" });
    } catch (error) {
      console.error('Error deleting glossary term:', error);
      res.status(500).json({ message: "Failed to delete term" });
    }
  });

  // Create case study (admin only)
  app.post("/api/admin/case-studies", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertCaseStudySchema.parse(req.body);
      const caseStudy = await storage.createCaseStudy(validatedData);
      res.status(201).json(caseStudy);
    } catch (error) {
      console.error('Error creating case study:', error);
      res.status(500).json({ message: "Failed to create case study" });
    }
  });

  // Update case study (admin only)
  app.patch("/api/admin/case-studies/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const caseStudy = await storage.updateCaseStudy(id, req.body);
      res.json(caseStudy);
    } catch (error) {
      console.error('Error updating case study:', error);
      res.status(500).json({ message: "Failed to update case study" });
    }
  });

  // Delete case study (admin only)
  app.delete("/api/admin/case-studies/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCaseStudy(id);
      res.json({ message: "Case study deleted" });
    } catch (error) {
      console.error('Error deleting case study:', error);
      res.status(500).json({ message: "Failed to delete case study" });
    }
  });

  // Get all resources (admin - includes drafts)
  app.get("/api/admin/resources", authenticateUser, requireAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      const resourcesList = await storage.getResources();
      res.json(resourcesList);
    } catch (error) {
      console.error('Error fetching all resources:', error);
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  // Create resource (admin only)
  app.post("/api/admin/resources", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertResourceSchema.parse(req.body);
      const resource = await storage.createResource(validatedData);
      res.status(201).json(resource);
    } catch (error) {
      console.error('Error creating resource:', error);
      res.status(500).json({ message: "Failed to create resource" });
    }
  });

  // Update resource (admin only)
  app.patch("/api/admin/resources/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const resource = await storage.updateResource(id, req.body);
      res.json(resource);
    } catch (error) {
      console.error('Error updating resource:', error);
      res.status(500).json({ message: "Failed to update resource" });
    }
  });

  // Delete resource (admin only)
  app.delete("/api/admin/resources/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      await storage.deleteResource(id);
      res.json({ message: "Resource deleted" });
    } catch (error) {
      console.error('Error deleting resource:', error);
      res.status(500).json({ message: "Failed to delete resource" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
