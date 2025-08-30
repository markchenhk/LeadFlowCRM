import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompanySchema, insertContactSchema, insertCrawlSessionSchema } from "@shared/schema";
import { spawn } from "child_process";
import path from "path";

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
      
      const parsed = contactsData.map(contact => insertContactSchema.parse(contact));
      const contacts = await storage.createContacts(parsed);
      res.json(contacts);
    } catch (error) {
      res.status(400).json({ message: "Invalid contacts data" });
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
