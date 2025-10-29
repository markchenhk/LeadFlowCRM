# Overview

EasyLeadFlow is a web-based CRM platform focused on lead discovery and contact management. The application enables users to discover email contacts by crawling company websites, manage companies and their associated contacts, and track engagement metrics. Built as a full-stack application with a React frontend and Express backend, it provides comprehensive tools for B2B lead generation and relationship management.

## Recent Major Features (October 2025)
- **AI Lead Finder**: AI-powered lead recommendation system using OpenRouter LLM integration that analyzes existing companies and generates recommendations for similar companies based on configurable attributes (industry, size, location, technology, business model)
- **Intelligent Verification**: Multi-layer verification system checking domain validity, company-domain matching, and business status with confidence scoring (60%+ threshold for acceptance)
- **Attribute Configuration**: User-configurable matching attributes with weight sliders (0-100%) to control importance of each factor in lead recommendations

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side is built with React 18 using TypeScript and modern tooling:
- **UI Framework**: Shadcn/ui components with Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite for fast development and optimized production builds

The architecture follows a component-based design with clear separation between UI components, pages, and business logic. The application uses a consistent design system with theming support and responsive layouts.

## Backend Architecture
The server-side uses Express.js with TypeScript in an ESM environment:
- **API Design**: RESTful endpoints for CRUD operations on companies, contacts, crawl sessions, and AI lead recommendations
- **Request Handling**: Express middleware for JSON parsing, logging, and error handling
- **Database Integration**: Drizzle ORM with type-safe schema definitions
- **Web Crawling**: Python-based email extraction service spawned as child processes
- **AI Services**: OpenRouter LLM integration for lead analysis and recommendation generation
- **Verification Services**: Domain validation, DNS checking, and company-domain matching algorithms
- **Data Validation**: Zod schemas shared between client and server for type safety

The backend implements a repository pattern through the storage layer, providing a clean abstraction over database operations with comprehensive CRUD methods for all entities. The AI Lead Finder uses a multi-stage pipeline: user configuration → existing company analysis → LLM recommendation generation → domain verification → confidence scoring → database storage.

## Data Storage Solutions
PostgreSQL database with Drizzle ORM:
- **Database Provider**: Neon serverless PostgreSQL with connection pooling
- **Schema Management**: Type-safe schema definitions with automatic TypeScript generation
- **Migration Strategy**: Drizzle Kit for schema migrations and database synchronization (using `npm run db:push --force`)
- **Data Models**: Companies, contacts, users, crawl sessions, lead finder configurations, company analyses, and lead recommendations with proper relationships
- **Query Builder**: Drizzle's SQL-like query builder for complex database operations

The schema includes proper indexing strategies and foreign key relationships to maintain data integrity while supporting efficient queries for analytics and reporting. The AI Lead Finder adds three new tables: `leadFinderConfig` (user attribute preferences), `companyAnalysis` (AI-extracted company attributes), and `leadRecommendations` (generated suggestions with verification details).

## Authentication and Authorization
Currently implements a basic user system:
- **User Management**: Simple username/password authentication structure
- **Session Handling**: Express sessions with PostgreSQL session store
- **Security**: Password hashing and session-based authentication
- **Access Control**: Basic user identification for data ownership

The authentication system is designed to be extensible for future OAuth integration or more sophisticated role-based access control.

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling and automatic scaling
- **Environment Configuration**: DATABASE_URL environment variable for database connection

## Frontend Libraries
- **Radix UI**: Accessible component primitives for building the design system
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **TanStack Query**: Server state management with intelligent caching and synchronization
- **React Hook Form**: Performant form handling with minimal re-renders
- **Zod**: TypeScript-first schema validation for runtime type safety

## Backend Dependencies
- **Drizzle ORM**: Type-safe database toolkit with PostgreSQL support
- **Express.js**: Web application framework for API development
- **OpenRouter**: Multi-model LLM API gateway providing access to GPT-4, Claude, Gemini, etc.
- **Python**: External crawling service for email extraction from websites
- **Beautiful Soup**: Python library for HTML parsing and web scraping
- **Node DNS Module**: For domain verification and MX record checking

## Development Tools
- **Vite**: Fast build tool with hot module replacement for development
- **TypeScript**: Static type checking across the entire application
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Integration**: Development environment optimizations and runtime error handling

The application is designed to run efficiently in both development and production environments, with proper error handling and logging throughout the stack.