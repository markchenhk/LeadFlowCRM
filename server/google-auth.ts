import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { users, type User } from "../shared/schema";
import { db } from "./db";
import { eq, or } from "drizzle-orm";
import { createSession, updateLastLogin } from "./auth";

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  throw new Error(
    "Google OAuth credentials not found. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET",
  );
}

// Configure Google OAuth strategy  
const domain = process.env.NODE_ENV === 'production' 
  ? (process.env.PROD_DOMAIN || 'easyleadflow.net')
  : (process.env.DEV_DOMAIN || '6341cd5c-0d66-4b18-84ce-b74044d06030-00-l6cl1cnq2169.kirk.replit.dev');

if (!domain || domain === 'undefined') {
  throw new Error(`Missing domain configuration for ${process.env.NODE_ENV} environment. Please set ${process.env.NODE_ENV === 'production' ? 'PROD_DOMAIN' : 'DEV_DOMAIN'} environment variable.`);
}

const callbackURL = `https://${domain}/rest/oauth2-credential/callback`;
console.log("Google OAuth callback URL:", callbackURL);

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: callbackURL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Extract user info from Google profile
        const googleId = profile.id;
        const email = profile.emails?.[0]?.value;
        const firstName = profile.name?.givenName || "";
        const lastName = profile.name?.familyName || "";
        const profileImage = profile.photos?.[0]?.value;

        if (!email) {
          return done(new Error("No email provided by Google"), false);
        }

        // Check if user already exists (by googleId or email)
        const [existingUser] = await db
          .select()
          .from(users)
          .where(or(eq(users.googleId, googleId), eq(users.email, email)));

        if (existingUser) {
          // Update existing user with Google info if needed
          const updateData: any = {
            lastLoginAt: new Date(),
          };

          // If user exists but doesn't have Google ID, add it
          if (!existingUser.googleId) {
            updateData.googleId = googleId;
            updateData.authProvider = "google";
          }

          // Update profile image if we have one from Google
          if (profileImage && !existingUser.profileImage) {
            updateData.profileImage = profileImage;
          }

          const [updatedUser] = await db
            .update(users)
            .set(updateData)
            .where(eq(users.id, existingUser.id))
            .returning();

          return done(null, updatedUser);
        }

        // Create new user from Google profile
        const username = email.split("@")[0] + "_google";

        const [newUser] = await db
          .insert(users)
          .values({
            username,
            email,
            firstName,
            lastName,
            googleId,
            profileImage,
            authProvider: "google",
            password: "", // No password needed for OAuth users
            credits: 1000, // Free plan users start with 1000 credits
            subscriptionPlan: "free",
            lastLoginAt: new Date(),
          })
          .returning();

        return done(null, newUser);
      } catch (error) {
        console.error("Google OAuth error:", error);
        return done(error, false);
      }
    },
  ),
);

// Serialize user for session
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id: string, done) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, id));

    done(null, user || null);
  } catch (error) {
    done(error, null);
  }
});

export { passport };
