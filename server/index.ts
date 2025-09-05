import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { v4 as uuidv4 } from "uuid";
import { passport } from "./google-auth";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Add Content Security Policy headers to allow Google OAuth and Stripe
app.use((req, res, next) => {
  // Set CSP header that allows Google OAuth, Stripe, and other necessary services
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com https://replit.com https://js.stripe.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "connect-src 'self' https://accounts.google.com https://www.googleapis.com https://api.stripe.com",
    "frame-src 'self' https://accounts.google.com https://js.stripe.com https://checkout.stripe.com",
    "form-action 'self' https://accounts.google.com"
  ].join('; '));
  
  next();
});

// Session configuration for Passport
app.use(session({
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
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
