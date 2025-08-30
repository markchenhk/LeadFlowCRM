import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompanySchema, insertContactSchema, insertCrawlSessionSchema, insertApiServiceSettingsSchema } from "@shared/schema";
import { spawn } from "child_process";
import path from "path";
import { EmailDiscoveryManager } from "./services/email-discovery";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Company routes
  app.get("/api/companies", async (req, res) => {
    try {
      const companies = await storage.getCompanies();
      res.json(companies);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.post("/api/companies", async (req, res) => {
    try {
      const parsed = insertCompanySchema.parse(req.body);
      const company = await storage.createCompany(parsed);
      res.json(company);
    } catch (error) {
      res.status(400).json({ message: "Invalid company data" });
    }
  });

  app.get("/api/companies/:id", async (req, res) => {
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

  app.put("/api/companies/:id", async (req, res) => {
    try {
      const company = await storage.updateCompany(req.params.id, req.body);
      res.json(company);
    } catch (error) {
      res.status(400).json({ message: "Failed to update company" });
    }
  });

  app.delete("/api/companies/:id", async (req, res) => {
    try {
      await storage.deleteCompany(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete company" });
    }
  });

  // Contact routes
  app.get("/api/contacts", async (req, res) => {
    try {
      const { search } = req.query;
      let contacts;
      
      if (search && typeof search === 'string') {
        contacts = await storage.searchContacts(search);
      } else {
        contacts = await storage.getContacts();
      }
      
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.get("/api/contacts/company/:companyId", async (req, res) => {
    try {
      const contacts = await storage.getContactsByCompany(req.params.companyId);
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch company contacts" });
    }
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const parsed = insertContactSchema.parse(req.body);
      const contact = await storage.createContact(parsed);
      res.json(contact);
    } catch (error) {
      res.status(400).json({ message: "Invalid contact data" });
    }
  });

  app.post("/api/contacts/batch", async (req, res) => {
    try {
      const { contacts: contactsData } = req.body;
      if (!Array.isArray(contactsData)) {
        return res.status(400).json({ message: "Contacts must be an array" });
      }
      
      console.log('Batch contact creation attempt:', {
        count: contactsData.length,
        sample: contactsData[0]
      });
      
      // Handle contacts without company - create default company BEFORE parsing
      const processedContacts = await Promise.all(
        contactsData.map(async (contact) => {
          console.log('Processing contact:', { 
            name: contact.name, 
            companyId: contact.companyId, 
            companyName: contact.companyName,
            hasCompanyId: !!contact.companyId,
            hasCompanyName: !!contact.companyName
          });
          
          if ((!contact.companyId || contact.companyId === null) && contact.companyName) {
            console.log('Creating company for contact with companyName:', contact.companyName);
            // Try to find existing company by name first
            const companies = await storage.getCompanies();
            let existingCompany = companies.find(c => 
              c.name.toLowerCase() === contact.companyName.toLowerCase()
            );
            
            if (!existingCompany) {
              console.log('Company not found, creating new company:', contact.companyName);
              // Create new company for this contact
              const newCompany = await storage.createCompany({
                name: contact.companyName,
                domain: `${contact.companyName.toLowerCase().replace(/\s+/g, '')}.com`,
                website: `https://${contact.companyName.toLowerCase().replace(/\s+/g, '')}.com`,
                description: `Company discovered through API search`
              });
              existingCompany = newCompany;
              console.log('Created new company:', existingCompany);
            } else {
              console.log('Found existing company:', existingCompany);
            }
            
            contact.companyId = existingCompany.id;
          } else if (!contact.companyId || contact.companyId === null) {
            console.log('Creating default company for contact without companyName');
            // Create generic "Discovered Contacts" company
            const companies = await storage.getCompanies();
            let defaultCompany = companies.find(c => c.name === "Discovered Contacts");
            
            if (!defaultCompany) {
              console.log('Default company not found, creating it');
              defaultCompany = await storage.createCompany({
                name: "Discovered Contacts",
                domain: "discovered-contacts.com",
                website: "https://discovered-contacts.com",
                description: "Default company for contacts discovered through API searches"
              });
              console.log('Created default company:', defaultCompany);
            } else {
              console.log('Found existing default company:', defaultCompany);
            }
            
            contact.companyId = defaultCompany.id;
          }
          
          // Remove companyName from contact data before parsing and ensure companyId is valid
          const { companyName, ...contactWithoutCompanyName } = contact;
          const finalContact = {
            ...contactWithoutCompanyName,
            companyId: contactWithoutCompanyName.companyId
          };
          
          console.log('Final processed contact:', {
            name: finalContact.name,
            companyId: finalContact.companyId,
            hasValidCompanyId: !!finalContact.companyId
          });
          
          return finalContact;
        })
      );
      
      console.log('Processed contacts before parsing:', {
        count: processedContacts.length,
        sample: processedContacts[0]
      });
      
      const parsed = processedContacts.map(contact => insertContactSchema.parse(contact));
      const contacts = await storage.createContacts(parsed);
      res.json(contacts);
    } catch (error) {
      console.error('Batch contact creation error:', error);
      res.status(400).json({ 
        message: "Invalid contacts data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.put("/api/contacts/:id", async (req, res) => {
    try {
      const contact = await storage.updateContact(req.params.id, req.body);
      res.json(contact);
    } catch (error) {
      res.status(400).json({ message: "Failed to update contact" });
    }
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    try {
      await storage.deleteContact(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  // Crawl session routes
  app.get("/api/crawl-sessions", async (req, res) => {
    try {
      const sessions = await storage.getCrawlSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch crawl sessions" });
    }
  });

  app.post("/api/crawl", async (req, res) => {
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

  app.get("/api/crawl/:sessionId/results", async (req, res) => {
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

  // API Service Settings routes
  app.get("/api/settings/services", async (req, res) => {
    try {
      // For now, use a hardcoded user ID. In production, get from auth
      const userId = "default-user";
      const settings = await storage.getApiServiceSettings(userId);
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch API service settings" });
    }
  });

  app.get("/api/settings/services/:serviceName", async (req, res) => {
    try {
      const userId = "default-user";
      const setting = await storage.getApiServiceSetting(userId, req.params.serviceName);
      if (!setting) {
        return res.status(404).json({ message: "Service setting not found" });
      }
      res.json(setting);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch service setting" });
    }
  });

  app.post("/api/settings/services", async (req, res) => {
    try {
      const userId = "default-user";
      const parsed = insertApiServiceSettingsSchema.parse({ ...req.body, userId });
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

  app.put("/api/settings/services/:id", async (req, res) => {
    try {
      const setting = await storage.updateApiServiceSetting(req.params.id, req.body);
      res.json(setting);
    } catch (error) {
      res.status(400).json({ message: "Failed to update service setting" });
    }
  });

  app.delete("/api/settings/services/:id", async (req, res) => {
    try {
      await storage.deleteApiServiceSetting(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete service setting" });
    }
  });

  // Email Discovery API route (new approach)
  app.post("/api/discover-emails", async (req, res) => {
    try {
      const { domain, companyId, filters } = req.body;
      
      // Support both domain search and people search
      if (!domain && !filters) {
        return res.status(400).json({ message: "Either domain or search filters are required" });
      }

      // Get enabled API service settings
      const userId = "default-user";
      const serviceSettings = await storage.getApiServiceSettings(userId);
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
            source: `${result.source} API`
          })));
        } else if (result.error) {
          errors.push(`${result.source}: ${result.error}`);
        }
      }

      // Remove duplicate emails
      const uniqueContacts = allContacts.filter((contact, index, self) =>
        index === self.findIndex(c => c.email === contact.email)
      );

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

      res.json({
        status: "completed",
        emails: uniqueContacts,
        emailsFound: uniqueContacts.length,
        servicesUsed: results.map(r => r.source),
        requestsUsed: totalRequestsUsed,
        errors: errors.length > 0 ? errors : undefined
      });

    } catch (error) {
      console.error("Email discovery error:", error);
      res.status(500).json({ message: "Failed to discover emails" });
    }
  });

  // Analytics routes
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
