import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { users, userSessions, type User as DBUser, type LoginData, type RegisterData } from '../shared/schema';
import { db } from './db';
import { eq, and, gt } from 'drizzle-orm';
import type { Request, Response, NextFunction } from 'express';

const SALT_ROUNDS = 12;
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export interface AuthenticatedRequest extends Request {
  user?: DBUser;
}

// Type alias for compatibility 
export type User = DBUser;

// Hash password
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

// Generate session token
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Create user session
export async function createSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await db.insert(userSessions).values({
    userId,
    token,
    expiresAt,
  });

  return token;
}

// Validate session token
export async function validateSession(token: string): Promise<DBUser | null> {
  const [session] = await db
    .select({
      user: users,
    })
    .from(userSessions)
    .innerJoin(users, eq(userSessions.userId, users.id))
    .where(
      and(
        eq(userSessions.token, token),
        gt(userSessions.expiresAt, new Date()),
        eq(users.isActive, true)
      )
    );

  return session?.user || null;
}

// Delete session
export async function deleteSession(token: string): Promise<void> {
  await db.delete(userSessions).where(eq(userSessions.token, token));
}

// Update last login
export async function updateLastLogin(userId: string): Promise<void> {
  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, userId));
}

// Register new user
export async function registerUser(userData: RegisterData): Promise<DBUser> {
  const hashedPassword = await hashPassword(userData.password);
  
  const [user] = await db
    .insert(users)
    .values({
      username: userData.username,
      password: hashedPassword,
      role: userData.role || 'user',
      credits: 1000, // Free plan users start with 1000 credits
      subscriptionPlan: 'free',
      authProvider: 'local',
    })
    .returning();

  return user;
}

// Login user
export async function loginUser(loginData: LoginData): Promise<{ user: DBUser; token: string } | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(and(
      eq(users.username, loginData.username),
      eq(users.isActive, true)
    ));

  if (!user || !user.password || !(await verifyPassword(loginData.password, user.password))) {
    return null;
  }

  const token = await createSession(user.id);
  await updateLastLogin(user.id);

  return { user, token };
}

// Authentication middleware
export async function authenticateUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.authToken;
  
  console.log('Auth middleware - Headers:', {
    authorization: req.headers.authorization ? 'present' : 'missing',
    cookie: req.headers.cookie ? 'present' : 'missing'
  });
  console.log('Auth middleware - Cookies:', req.cookies);
  console.log('Auth middleware - Token found:', token ? 'yes' : 'no');

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const user = await validateSession(token);
  console.log('Auth middleware - User validation:', user ? 'valid' : 'invalid');
  if (!user) {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }

  req.user = user;
  next();
}

// Admin role middleware
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }

  next();
}

// Optional authentication middleware (doesn't fail if no auth)
export async function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.authToken;

  if (token) {
    const user = await validateSession(token);
    if (user) {
      req.user = user;
    }
  }

  next();
}