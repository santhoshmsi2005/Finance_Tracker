# Personal Finance Tracker — Backend API

Next.js App Router + TypeScript + Prisma + Neon PostgreSQL backend implementing the `/api/v1` contract defined in `BACKEND.MD`.

## Features

- Opaque HttpOnly cookie sessions (`ft_session`) with HMAC-SHA256 hashed tokens stored in PostgreSQL `Session` table.
- Password hashing with `bcryptjs` (cost factor 12) and rate-limited auth endpoints.
- Strict Zod validation with field-level `422` error reporting and origin-based CSRF protection.
- Monetary arithmetic using Prisma `Decimal(14, 2)` and calendar-date-only storage (`DATE`).
- Complete `/api/v1` REST API: Auth, Dashboard, Transactions, Categories (with safe reassignment), Budgets, Savings Goals + Atomic Contributions, Monthly Reports, CSV Export (with formula-injection neutralization), and Settings.

## Environment Variables

Copy `.env.example` to `.env` (for Prisma CLI) and `.env.local` (for Next.js):

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
SESSION_SECRET="replace-with-a-long-random-secret-at-least-32-chars"
NEXT_PUBLIC_APP_URL="http://localhost:3001"
CORS_ORIGINS="http://localhost:3000"
COOKIE_CROSS_SITE="false"
DEFAULT_CURRENCY="INR"
SEED_DEMO_DATA="false"
```

When hosting the backend on a separate domain from the frontend over HTTPS, set `COOKIE_CROSS_SITE="true"` and include the production frontend origin in `CORS_ORIGINS`.

## Setup & Commands

```bash
npm install
npm run db:generate
npm run db:migrate     # or `npm run db:deploy` in production
npm run db:seed        # seeds demo account alex.demo@financetracker.dev
npm run dev            # starts backend API server on http://localhost:3001
```

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Implemented Endpoints (`/api/v1`)

- `GET /api/v1/health`
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`
- `GET /api/v1/dashboard?month=YYYY-MM`
- `GET /api/v1/transactions`, `POST /api/v1/transactions`, `GET/PATCH/DELETE /api/v1/transactions/:id`
- `GET /api/v1/categories`, `POST /api/v1/categories`, `GET/PATCH/DELETE /api/v1/categories/:id`
- `GET /api/v1/budgets?month=YYYY-MM`, `POST /api/v1/budgets`, `GET/PATCH/DELETE /api/v1/budgets/:id`
- `GET /api/v1/goals`, `POST /api/v1/goals`, `GET/PATCH/DELETE /api/v1/goals/:id`
- `GET/POST /api/v1/goals/:id/contributions`, `DELETE /api/v1/goals/:id/contributions/:contributionId`
- `GET /api/v1/reports/monthly?month=YYYY-MM`
- `GET /api/v1/export/transactions`
- `GET /api/v1/settings`, `PATCH /api/v1/settings`
