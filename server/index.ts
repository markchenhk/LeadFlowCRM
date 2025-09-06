import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { registerRoutes } from "./routes";
import { serveStatic, log } from "./vite-static";
import { storage } from "./storage";
import { v4 as uuidv4 } from "uuid";
import { passport } from "./google-auth";
import { db, pool } from "./db";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Skip CSP for auth routes to avoid conflicts with Replit's CSP
app.use((req, res, next) => {
  // Don't set CSP headers for OAuth routes since Replit handles CSP
  // and our custom headers are conflicting with Replit's CSP system
  next();
});

// Session configuration for Passport with PostgreSQL store
const PgSession = ConnectPgSimple(session);

app.use(session({
  store: new PgSession({
    pool: pool, // Use the database pool directly
    tableName: 'user_sessions', // Table name for sessions
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport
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
      res.cookie('visitor_session', sessionId, {
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });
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

(async () => {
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
  const defaultPort = process.env.REPLIT_DOMAINS ? "5000" : "3000";
  const port = parseInt(process.env.PORT || defaultPort, 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
