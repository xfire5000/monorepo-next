# Enterprise Micro-Frontend Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.2.4-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-blue?style=flat-square&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Turborepo](https://img.shields.io/badge/Turborepo-2.9.6-ef4444?style=flat-square&logo=turborepo)](https://turbo.build/)
[![pnpm](https://img.shields.io/badge/pnpm-10.15.1-orange?style=flat-square&logo=pnpm)](https://pnpm.io/)
[![Express](https://img.shields.io/badge/Express-4.19.2-000?style=flat-square&logo=express)](https://expressjs.com/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-5.23.0-0170fe?style=flat-square&logo=antdesign)](https://ant.design/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1.0-6BA539?style=flat-square&logo=openapiinitiative)](https://www.openapis.org/)
[![JWT](https://img.shields.io/badge/JWT-Secure-000000?style=flat-square&logo=jsonwebtokens)](https://jwt.io/)

---

## 📋 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Available Commands](#available-commands)
- [Creating a New Subsystem](#creating-a-new-subsystem)
- [Security](#security)
- [API Gateway](#api-gateway)
- [OpenAPI Integration](#openapi-integration)
- [Development Workflow](#development-workflow)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Architecture Overview

This project implements a **Multi-Zones Micro-Frontend Architecture** using
Next.js 16, designed to support **70 independent subsystems** with minimal RAM
consumption and maximum scalability.
┌─────────────────────────────────────────────────────────────────────────────┐
│ Browser │
└─────────────────────────────────────────────────────────────────────────────┘
│ ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ Gateway (Port 8080) │ │ • Authentication (JWT) │ │ • Rate Limiting │ │ •
Request Routing │ │ • HSTS Security │
└─────────────────────────────────────────────────────────────────────────────┘
│ ┌───────────────────────┼───────────────────────┐ ▼ ▼ ▼ ┌───────────────────┐
┌───────────────────┐ ┌───────────────────┐ │ Shell (Port 3000)│ │ Subsystem 1
(3001)│ │ Subsystem N (30xx)│ │ • Main Container │ │ • Financial │ │ • Other
Services │ │ • Auth Provider │ │ • HR │ │ │ └───────────────────┘
└───────────────────┘ └───────────────────┘

text

**Key Benefits:**

- ✅ Independent deployment of each subsystem
- ✅ Low RAM usage (~50-100MB per subsystem)
- ✅ Full App Router support
- ✅ Turbopack enabled for fast development
- ✅ Centralized authentication via Gateway
- ✅ Type-safe API calls with OpenAPI

---

## Technology Stack

| Technology             | Version | Purpose                                    |
| ---------------------- | ------- | ------------------------------------------ |
| **Next.js**            | 16.2.4  | React Framework with App Router, Turbopack |
| **React**              | 19.2.4  | UI Library                                 |
| **TypeScript**         | 5.x     | Type Safety                                |
| **Turborepo**          | 2.9.6   | Monorepo Management, Task Orchestration    |
| **pnpm**               | 10.15.1 | Fast, disk-efficient package manager       |
| **Express**            | 4.19.2  | API Gateway                                |
| **Ant Design**         | 5.23.0  | Enterprise UI Components                   |
| **Tailwind CSS**       | 4.x     | Utility-first CSS framework                |
| **OpenAPI**            | 3.1.0   | API Documentation & Type Generation        |
| **openapi-fetch**      | 0.15.x  | Type-safe HTTP client                      |
| **openapi-typescript** | 7.13.x  | OpenAPI to TypeScript compiler             |
| **JWT**                | -       | JSON Web Tokens for authentication         |
| **Helmet**             | 7.1.x   | Security headers middleware                |
| **Winston**            | -       | Logging (optional)                         |

---

## Project Structure

enterprise-mfe/ ├── apps/ │ ├── shell/ # Main container application │ │ ├──
app/ # Next.js App Router pages │ │ ├── providers/ # Auth, UI providers │ │ └──
next.config.ts │ ├── subsystem1/ # Individual subsystem (financial) │ ├──
subsystem2/ # Individual subsystem (HR) │ └── ... up to 70 subsystems ├──
packages/ │ ├── shared-auth/ # Shared authentication utilities │ ├──
shared-config/ # Shared configuration (client/server) │ ├── shared-openapi/ #
OpenAPI client and types │ ├── shared-types/ # Shared TypeScript types │ ├──
shared-ui/ # Shared UI components + Ant Design │ └── shared-utils/ # Shared
utility functions ├── gateway/ │ ├── src/ │ │ ├── server.ts # Express Gateway
server │ │ ├── middleware/ # Auth, rate limiting │ │ └── routes/ # Auth, status
routes │ └── package.json ├── scripts/ │ ├── create-subsystem.js # Auto-create
new subsystems │ └── sync-openapi.js # Sync OpenAPI from backend ├──
turbo.json # Turborepo configuration ├── pnpm-workspace.yaml # Workspace
configuration ├── prettier.config.js # Shared Prettier config └── package.json #
Root package.json

text

---

## Prerequisites

| Requirement       | Version        | Installation                     |
| ----------------- | -------------- | -------------------------------- |
| Node.js           | 20.x or higher | [Download](https://nodejs.org/)  |
| pnpm              | 10.x or higher | `npm install -g pnpm`            |
| Git               | Latest         | [Download](https://git-scm.com/) |
| Docker (optional) | Latest         | For production deployment        |

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/enterprise-mfe.git
cd enterprise-mfe
2. Install Dependencies
bash
# Install all dependencies for all apps and packages
pnpm install
3. Environment Variables
Create a .env file in the root directory:

env
# Gateway Configuration
NEXT_PUBLIC_GATEWAY_URL=http://localhost:8080
GATEWAY_BACKEND_C_SHARP_URL=http://localhost:5000
JWT_SECRET=your-super-secret-key-change-in-production

# Backend C# OpenAPI (optional - for sync)
BACKEND_OPENAPI_URL=http://localhost:5000/swagger/v1/swagger.json
4. Run Development Servers
bash
# Terminal 1 - Start Gateway (required for auth and routing)
cd gateway
pnpm dev

# Terminal 2 - Start all subsystems (Shell + Subsystems)
pnpm dev
Available Commands
Development Commands
Command	Description
pnpm dev	Run all apps in development mode (parallel)
pnpm dev:shell	Run only the Shell application
pnpm dev:subsystem	Run all subsystems (subsystem1, subsystem2, etc.)
pnpm dev:gateway	Run only the API Gateway
Build Commands
Command	Description
pnpm build	Build all apps
pnpm build:shell	Build only Shell
pnpm build:subsystems	Build all subsystems
Production Commands
Command	Description
pnpm start	Start all apps in production mode
pnpm start:shell	Start only Shell
Code Quality
Command	Description
pnpm lint	Run ESLint on all apps
pnpm typecheck	Run TypeScript type checking
pnpm format	Format all code with Prettier
pnpm format:check	Check formatting without applying
Utilities
Command	Description
pnpm create:subsystem	Create a new subsystem interactively
pnpm openapi:sync	Sync OpenAPI spec from C# backend
pnpm openapi:generate	Generate TypeScript types from OpenAPI
pnpm clean	Clean build outputs (keeps node_modules)
pnpm clean:all	Full clean (removes node_modules and cache)
Filter Commands (Turborepo)
bash
# Run command on specific app
turbo run dev --filter=subsystem1

# Run on multiple apps
turbo run build --filter=shell --filter=subsystem1

# Run on all subsystems
turbo run dev --filter=subsystem*
Creating a New Subsystem
The project includes an interactive script to create new subsystems automatically.

bash
pnpm create:subsystem
Interactive Prompts:

text
📁 Subsystem name (e.g., subsystem3): subsystem3
ℹ️ Suggested port: 3003
Use port 3003? (yes/no): yes
What the script creates automatically:

text
apps/subsystem3/
├── app/
│   ├── dashboard/page.tsx    # Dashboard page
│   ├── layout.tsx            # Root layout with providers
│   ├── globals.css           # Tailwind styles
│   └── api/data/route.ts     # Example API route
├── src/
│   └── proxy.ts              # Next.js 16 proxy middleware
├── next.config.ts            # Multi-Zones configuration
├── package.json              # Dependencies from Shell versions
├── tsconfig.json
├── postcss.config.mjs
└── eslint.config.mjs
After creation:

Shell rewrites are automatically updated

Gateway automatically discovers the new subsystem on restart

Dependencies are installed automatically

Security
1. Authentication Flow
text
User → Gateway (login) → Backend C# (validate)
                ↓
         Returns JWT Token
                ↓
User → Gateway (with token) → Subsystem
                ↓
    Gateway validates token & injects user headers
2. Security Headers (Gateway)
Header	Value	Purpose
Strict-Transport-Security	max-age=31536000; includeSubDomains; preload	Enforces HTTPS
X-Frame-Options	DENY	Prevents clickjacking
X-Content-Type-Options	nosniff	Prevents MIME sniffing
X-XSS-Protection	1; mode=block	XSS protection
3. Rate Limiting
typescript
// Gateway rate limit configuration
rateLimit: {
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100                    // 100 requests per window
}
4. JWT Configuration
typescript
// JWT payload structure
interface TokenPayload {
  userId: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'viewer';
  permissions: string[];
  subsystems: string[];      // Which subsystems user can access
}
5. User Headers Injection
Gateway injects user information into request headers for downstream subsystems:

Header	Description
X-User-Id	User unique identifier
X-User-Email	User email address
X-User-Role	User role (admin/user/viewer)
X-User-Permissions	JSON array of permissions
X-User-Subsystems	JSON array of accessible subsystems
6. CORS Configuration
typescript
// Gateway allows requests from all subsystem origins
const allowedOrigins = [
  'http://localhost:3000',  // Shell
  'http://localhost:3001',  // Subsystem 1
  // ... up to subsystem 70
];
API Gateway
The Gateway is the single entry point for all client requests.

Endpoints
Endpoint	Method	Description	Auth Required
/api/auth/login	POST	User authentication	No
/api/auth/validate	GET	Validate JWT token	Yes (Bearer)
/api/auth/refresh	POST	Refresh JWT token	Yes (Bearer)
/api/auth/logout	POST	Logout	Yes (Bearer)
/health	GET	Health check	No
/api/status	GET	Gateway status with subsystems list	No
/{subsystem}/*	ALL	Proxy to specific subsystem	Yes (except public paths)
Proxy Routing
Requests are automatically routed to subsystems:

text
Client Request: http://localhost:8080/subsystem1/api/transactions
Gateway Proxies → http://localhost:3001/api/transactions
Headers Added: X-User-Id, X-User-Email, X-User-Role, X-User-Permissions
Starting Gateway
bash
cd gateway
pnpm dev
Gateway runs on http://localhost:8080

Gateway Health Check
bash
curl http://localhost:8080/health

# Response:
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "subsystems": ["shell", "subsystem1", "subsystem2"]
}
OpenAPI Integration
The project uses openapi-typescript and openapi-fetch for type-safe API calls.

Sync OpenAPI from Backend C#
bash
# Download OpenAPI spec and generate TypeScript types
pnpm openapi:sync
Manual Type Generation
bash
# Generate types from existing openapi.json
pnpm openapi:generate
Generated Types Structure
typescript
// packages/shared-openapi/src/types.ts (auto-generated)
export interface paths {
  '/api/auth/login': {
    post: {
      requestBody: {
        content: {
          'application/json': {
            email: string;
            password: string;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              success: boolean;
              token: string;
              user: { id: string; email: string; name: string; role: string };
            };
          };
        };
        401: {
          content: {
            'application/json': { success: boolean; error: string };
          };
        };
      };
    };
  };
  '/api/auth/validate': {
    get: {
      responses: {
        200: {
          content: {
            'application/json': { success: boolean; user: any };
          };
        };
      };
    };
  };
}
Using the API Client
typescript
import { apiClient } from '@repo/shared-openapi/client';

// Type-safe API call
const { data, error } = await apiClient.GET('/api/auth/validate');

// With query parameters
const { data } = await apiClient.GET('/subsystem1/api/transactions', {
  params: { query: { limit: 10, page: 1 } }
});

// POST request
const { data } = await apiClient.POST('/api/auth/login', {
  body: { email: 'admin@example.com', password: 'admin123' }
});
API Client Structure
typescript
// packages/shared-openapi/src/client.ts
export const apiClient = createClient<paths>({
  baseUrl: process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:8080',
});

// Predefined API groups
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.POST('/api/auth/login', { body: { email, password } }),
  validate: () => apiClient.GET('/api/auth/validate'),
  logout: () => apiClient.POST('/api/auth/logout'),
};

export const financialApi = {
  getTransactions: (limit?: number, page?: number) =>
    apiClient.GET('/subsystem1/api/transactions', {
      params: { query: { limit, page } }
    }),
};
Development Workflow
1. Typical Development Session
bash
# Terminal 1 - Start Gateway (required)
cd gateway && pnpm dev

# Terminal 2 - Start Shell and all Subsystems
pnpm dev
Access the application:

Shell: http://localhost:8080/shell

Subsystem 1: http://localhost:8080/subsystem1/dashboard

Gateway Health: http://localhost:8080/health

2. Working on a Specific Subsystem
bash
# Run only the subsystem you're working on
cd apps/subsystem1 && pnpm dev

# Or with Turborepo filter
turbo run dev --filter=subsystem1
3. Creating a New Subsystem
bash
pnpm create:subsystem
4. After Code Changes
bash
# Format code
pnpm format

# Type check
pnpm typecheck

# Lint
pnpm lint

# Run all checks together
pnpm typecheck && pnpm lint && pnpm format
5. Before Committing
bash
# Run all quality checks
pnpm typecheck
pnpm lint
pnpm format

# Stage and commit
git add .
git commit -m "Your commit message"
6. Working with OpenAPI
bash
# When backend API changes, sync OpenAPI
pnpm openapi:sync

# Watch mode for automatic sync (development)
pnpm openapi:watch
Deployment
Production Build
bash
# Build all apps
pnpm build

# Start production servers
pnpm start
Docker Deployment (Recommended)
Dockerfile for each subsystem:

dockerfile
# Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
Dockerfile for Gateway:

dockerfile
# gateway/Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

EXPOSE 8080
CMD ["node", "dist/server.js"]
Docker Compose for Production:

yaml
# docker-compose.yml
version: '3.8'

services:
  gateway:
    build: ./gateway
    ports:
      - "8080:8080"
    env_file:
      - .env
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
    restart: unless-stopped

  shell:
    build: ./apps/shell
    ports:
      - "3000:3000"
    depends_on:
      - gateway
    deploy:
      resources:
        limits:
          memory: 256M
          cpus: '0.3'
    restart: unless-stopped

  subsystem1:
    build: ./apps/subsystem1
    ports:
      - "3001:3001"
    depends_on:
      - gateway
    deploy:
      resources:
        limits:
          memory: 256M
          cpus: '0.3'
    restart: unless-stopped

# ... up to 70 subsystems
Running with Docker Compose
bash
# Build and start all services
docker-compose up -d

# Scale subsystems
docker-compose up -d --scale subsystem1=3

# View logs
docker-compose logs -f gateway

# Stop all services
docker-compose down
Environment-Specific Configuration
bash
# Development
NODE_ENV=development
NEXT_PUBLIC_GATEWAY_URL=http://localhost:8080

# Staging
NODE_ENV=staging
NEXT_PUBLIC_GATEWAY_URL=https://staging-gateway.company.com

# Production
NODE_ENV=production
NEXT_PUBLIC_GATEWAY_URL=https://gateway.company.com
Troubleshooting
Common Issues and Solutions
Issue	Solution
Gateway not starting	Check if port 8080 is free: netstat -ano | findstr :8080 (Windows) or lsof -i :8080 (Mac/Linux)
Module not found errors	Run pnpm install to reinstall dependencies
TypeScript errors with CSS imports	Add // @ts-expect-error before CSS imports or create a declaration file
Subsystem not accessible	Verify Gateway is running and subsystem port is correct in config
Authentication failed	Check JWT_SECRET matches between Gateway and Backend C#
High RAM usage	Run only needed subsystems: turbo run dev --filter=shell --filter=subsystem1
OpenAPI generation fails	Ensure backend C# is running at http://localhost:5000 or copy sample file
Gateway proxy error	Check that subsystem is running on expected port
CORS errors in browser	Verify Gateway CORS configuration includes all subsystem origins
404 on subsystem routes	Check Shell rewrites configuration and subsystem basePath
Clearing Cache
bash
# Clear Turborepo cache only
pnpm clean

# Full clean (all node_modules and cache)
pnpm clean:all

# Reinstall everything
pnpm clean:all && pnpm install
Checking Gateway Health
bash
# Basic health check
curl http://localhost:8080/health

# Detailed status
curl http://localhost:8080/api/status

# Expected response:
# {
#   "status": "ok",
#   "timestamp": "2024-01-15T10:30:00.000Z",
#   "subsystems": ["shell", "subsystem1", "subsystem2"]
# }
Debugging Authentication
bash
# Login request
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'

# Validate token (replace TOKEN with actual JWT)
curl -X GET http://localhost:8080/api/auth/validate \
  -H "Authorization: Bearer TOKEN"
Checking Subsystem Connectivity
bash
# Direct access (bypass Gateway)
curl http://localhost:3001/health

# Through Gateway
curl http://localhost:8080/subsystem1/health
Logging
Gateway logs: Displayed in Terminal 1

Subsystem logs: Displayed in Terminal 2

Access logs: Gateway uses morgan for HTTP request logging

Error logs: Gateway errors are logged to console with timestamps

Performance Monitoring
bash
# Monitor RAM usage per subsystem (Linux/Mac)
ps aux | grep node

# Monitor RAM usage (Windows PowerShell)
Get-Process -Name node | Select-Object CPU, WorkingSet64, ProcessName

# Check specific port usage
lsof -i :3000  # Mac/Linux
netstat -ano | findstr :3000  # Windows
📞 Support
For issues or questions:

Check the Troubleshooting section

Review Gateway logs for authentication/proxy errors

Verify subsystem ports are not conflicting

Ensure all environment variables are properly set

Check that Backend C# service is running and accessible

📄 License
MIT

🚀 Quick Start Summary
bash
# 1. Clone and install
git clone https://github.com/your-org/enterprise-mfe.git
cd enterprise-mfe
pnpm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# 3. Start Gateway (Terminal 1)
cd gateway && pnpm dev

# 4. Start subsystems (Terminal 2)
pnpm dev

# 5. Access the application
# Shell: http://localhost:8080/shell
# Subsystem 1: http://localhost:8080/subsystem1/dashboard

# 6. Create a new subsystem
pnpm create:subsystem

# 7. Sync OpenAPI from backend
pnpm openapi:sync
Made with ❤️ using Next.js 16 + Turborepo + Express Gateway | Multi-Zones Micro-Frontend Architecture
```
