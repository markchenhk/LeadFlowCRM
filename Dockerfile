# Multi-stage build for Node.js application
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY pyproject.toml ./
COPY uv.lock ./

# Install Node.js dependencies
RUN npm ci --only=production --ignore-scripts

# Install Python dependencies
RUN apk add --no-cache python3 py3-pip
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
RUN pip install --no-cache-dir beautifulsoup4 lxml requests

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Install all dependencies including devDependencies for build
RUN npm ci

# Accept build arguments for Vite environment variables
ARG VITE_STRIPE_PUBLIC_KEY
ENV VITE_STRIPE_PUBLIC_KEY=$VITE_STRIPE_PUBLIC_KEY

# Build application
RUN npm run build

# Production image, copy all the files and run the app
FROM base AS runner
WORKDIR /app

# Install PostgreSQL client for pg_isready
RUN apk add --no-cache postgresql-client

ENV NODE_ENV=production
ENV PORT=6000

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy Python virtual environment
COPY --from=deps /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Copy the built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts

# Install only production dependencies for runtime
RUN npm ci --only=production --ignore-scripts

# Copy Python scripts and other necessary files
COPY --from=builder /app/server/services ./server/services
COPY --from=builder /app/server/vite-dev.ts ./server/vite-dev.ts
COPY --from=builder /app/vite.config.ts ./vite.config.ts
COPY --from=builder /app/shared ./shared

USER nextjs

EXPOSE 3000

ENV PORT=3000

CMD ["node", "dist/index.js"]
