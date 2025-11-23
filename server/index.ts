import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import cookieParser from "cookie-parser";
import { registerRoutes } from "./routes";
import { serveStatic, log } from "./vite-static";
import { storage } from "./storage";
import { v4 as uuidv4 } from "uuid";
import { passport } from "./google-auth";
import { db, pool } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Skip CSP for auth routes to avoid conflicts with Replit's CSP
app.use((req, res, next) => {
  // Don't set CSP headers for OAuth routes since Replit handles CSP
  // and our custom headers are conflicting with Replit's CSP system
  next();
});

// Configure express-session for Passport OAuth
const PgSession = ConnectPgSimple(session);
app.use(session({
  store: new PgSession({
    pool: pool,
    tableName: 'sessions'
  }),
  secret: process.env.SESSION_SECRET || 'change_this_session_secret_in_production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport with sessions for OAuth
app.use(passport.initialize());
app.use(passport.session());

// Visitor tracking middleware
app.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Only track non-API routes (website pages)
    if (req.path.startsWith('/api') || req.path.startsWith('/_vite') || req.path.includes('.')) {
      return next();
    }

    const userAgent = req.headers['user-agent'] || '';
    const referer = req.headers.referer;
    const ipAddress = req.ip || req.connection.remoteAddress || '127.0.0.1';
    
    // Simple bot detection
    const botIndicators = ['bot', 'crawler', 'spider', 'scraper', 'facebook', 'twitter'];
    const isBot = botIndicators.some(indicator => 
      userAgent.toLowerCase().includes(indicator)
    );
    
    // Parse browser and OS from user agent
    let browser = 'Unknown';
    let os = 'Unknown';
    let device = 'desktop';
    
    if (userAgent.includes('Chrome')) browser = 'Chrome';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';
    else if (userAgent.includes('Safari')) browser = 'Safari';
    else if (userAgent.includes('Edge')) browser = 'Edge';
    
    if (userAgent.includes('Windows')) os = 'Windows';
    else if (userAgent.includes('Macintosh')) os = 'macOS';
    else if (userAgent.includes('Linux')) os = 'Linux';
    else if (userAgent.includes('Android')) os = 'Android';
    else if (userAgent.includes('iOS')) os = 'iOS';
    
    if (userAgent.includes('Mobile') || userAgent.includes('Android')) device = 'mobile';
    else if (userAgent.includes('Tablet') || userAgent.includes('iPad')) device = 'tablet';
    
    // Generate or get session ID from cookie
    let sessionId = req.cookies?.visitor_session;
    if (!sessionId) {
      sessionId = uuidv4();
      const visitorCookieOptions: any = {
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
      };
      res.cookie('visitor_session', sessionId, visitorCookieOptions);
    }
    
    // Record the visit asynchronously (don't block the request)
    setImmediate(async () => {
      try {
        await storage.trackVisitorAnalytics({
          ipAddress,
          userAgent,
          referer,
          pagePath: req.path,
          sessionId,
          browser,
          os,
          device,
          isBot,
        });
      } catch (error) {
        // Silently log tracking errors to avoid disrupting user experience
        console.error('Visitor tracking error:', error);
      }
    });
    
  } catch (error) {
    console.error('Visitor tracking middleware error:', error);
  }
  
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Ensure default admin user exists
async function ensureDefaultAdminUser() {
  try {
    // Check if admin user exists
    const [existingAdmin] = await db.select().from(users).where(eq(users.role, 'admin')).limit(1);
    
    if (!existingAdmin) {
      console.log('No admin user found. Creating default admin user...');
      const { hashPassword } = await import('./auth');
      const hashedPassword = await hashPassword('password');
      
      const [newAdmin] = await db.insert(users).values({
        username: 'admin',
        password: hashedPassword,
        role: 'admin',
        credits: 1000,
        subscriptionPlan: 'premium',
        authProvider: 'local',
        isActive: true
      }).returning();
      
      console.log(`✓ Default admin user created: username='admin', password='password'`);
      return newAdmin;
    } else {
      console.log(`✓ Admin user exists: ${existingAdmin.username}`);
      return existingAdmin;
    }
  } catch (error) {
    console.error('Error ensuring default admin user:', error);
    return null;
  }
}

// Initialize API services from environment variables
async function initializeApiServices() {
  try {
    console.log('Initializing API services from environment variables...');
    
    // Ensure admin user exists first
    const adminUser = await ensureDefaultAdminUser();
    
    let adminUserId: string;
    if (!adminUser) {
      console.log('Failed to create or find admin user, email discovery services cannot be initialized.');
      return;
    } else {
      adminUserId = adminUser.id;
      console.log(`Using admin user: ${adminUser.id}`);
    }
    
    // Check for Hunter.io API key
    const hunterApiKey = process.env.HUNTER_API_KEY;
    if (hunterApiKey) {
      console.log('Found HUNTER_API_KEY in environment');
      const existingHunter = await storage.getApiServiceSetting(adminUserId, 'hunter');
      if (!existingHunter) {
        await storage.createApiServiceSetting({
          userId: adminUserId,
          serviceName: 'hunter',
          isEnabled: true,
          apiKey: hunterApiKey,
          baseUrl: 'https://api.hunter.io/v2',
          requestsLimit: 0
        });
        console.log('✓ Hunter.io API key initialized for admin user');
      } else {
        // Update if key changed
        if (existingHunter.apiKey !== hunterApiKey) {
          await storage.updateApiServiceSetting(existingHunter.id, {
            apiKey: hunterApiKey,
            isEnabled: true
          });
          console.log('✓ Hunter.io API key updated for admin user');
        } else {
          console.log('✓ Hunter.io already configured for admin user');
        }
      }
    }
    
    // Check for Apollo.io API key
    const apolloApiKey = process.env.APOLLO_API_KEY;
    if (apolloApiKey) {
      console.log('Found APOLLO_API_KEY in environment');
      const existingApollo = await storage.getApiServiceSetting(adminUserId, 'apollo');
      if (!existingApollo) {
        await storage.createApiServiceSetting({
          userId: adminUserId,
          serviceName: 'apollo',
          isEnabled: true,
          apiKey: apolloApiKey,
          baseUrl: 'https://api.apollo.io/v1',
          requestsLimit: 0
        });
        console.log('✓ Apollo.io API key initialized for admin user');
      } else {
        // Update if key changed
        if (existingApollo.apiKey !== apolloApiKey) {
          await storage.updateApiServiceSetting(existingApollo.id, {
            apiKey: apolloApiKey,
            isEnabled: true
          });
          console.log('✓ Apollo.io API key updated for admin user');
        } else {
          console.log('✓ Apollo.io already configured for admin user');
        }
      }
    }
    
    // Check for OpenRouter API key
    const openrouterApiKey = process.env.OPENROUTER_API_KEY;
    if (openrouterApiKey) {
      console.log('Found OPENROUTER_API_KEY in environment');
      const existingOpenRouter = await storage.getApiServiceSetting(adminUserId, 'openrouter');
      if (!existingOpenRouter) {
        await storage.createApiServiceSetting({
          userId: adminUserId,
          serviceName: 'openrouter',
          isEnabled: true,
          apiKey: openrouterApiKey,
          baseUrl: 'https://openrouter.ai/api/v1',
          settings: { model: 'openai/gpt-4o-mini' },
          requestsLimit: 0
        });
        console.log('✓ OpenRouter API key initialized for admin user');
      } else {
        // Update if key changed
        if (existingOpenRouter.apiKey !== openrouterApiKey) {
          await storage.updateApiServiceSetting(existingOpenRouter.id, {
            apiKey: openrouterApiKey,
            isEnabled: true
          });
          console.log('✓ OpenRouter API key updated for admin user');
        } else {
          console.log('✓ OpenRouter already configured for admin user');
        }
      }
    }
    
    console.log('API services initialization complete');
  } catch (error) {
    console.error('Error initializing API services:', error);
  }
}

(async () => {
  // Initialize API services from environment variables
  await initializeApiServices();
  
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    // Import vite dev middleware lazily to avoid bundling it into production
    // Use string concatenation to prevent esbuild from following this import
    const viteDevPath = "./vite-" + "dev";
    const { setupVite } = await import(viteDevPath);
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Use port 3000 by default for production, port 5000 for Replit development
  // this serves both the API and the client.
  const defaultPort = process.env.DEV_DOMAIN ? "5000" : "3000";
  const port = parseInt(process.env.PORT || defaultPort, 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
