# Personal Finance Tracker — Frontend

Next.js (App Router) + TypeScript + Tailwind CSS + Recharts frontend for the Personal Finance Tracker.
It connects to the hosted backend: https://finance-tracker-backend-pajn.vercel.app

## Pages

- `/login`, `/register` — Authentication with Zod validation and HttpOnly session cookies.
- `/dashboard` — Overview with balance, income/expense charts, category breakdowns, goals, budgets, and recent transactions.
- `/transactions` — Search, filters, sorting, pagination, add/edit/delete, and CSV export.
- `/budgets` — Monthly category limits with spending status.
- `/categories` — Income and expense category manager.
- `/goals` — Savings goals with contribution history.
- `/reports` — Monthly statement, daily cashflow chart, breakdowns, and CSV export.
- `/settings` — Profile name, currency, theme, and logout.

## How the connection works

The browser calls `/api/v1/*` on the frontend. `next.config.ts` rewrites those requests to
`BACKEND_API_URL`, so session cookies stay same-origin and work without extra CORS setup.

## Setup and run (local)

Requirements: Node.js 18.18+ (Node 20 or 22 recommended) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Environment: .env.local is already set to the hosted backend.
#    To change it, edit BACKEND_API_URL in .env.local (no trailing slash).

# 3. Run in development mode
npm run dev
# Open http://localhost:3000
```

Production-style local run:

```bash
npm run build     # rebuild whenever BACKEND_API_URL changes (rewrites are fixed at build time)
npm run start     # serves on http://localhost:3000
```

Other scripts: `npm run typecheck`, `npm run lint`.

## Deploying the frontend (e.g. Vercel)

1. Import this folder as a Vercel project (framework: Next.js).
2. Add the environment variable `BACKEND_API_URL` = `https://finance-tracker-backend-pajn.vercel.app`
   and leave `NEXT_PUBLIC_API_URL` empty.
3. Deploy. Then add your frontend URL (for example `https://your-app.vercel.app`) to the
   backend's `CORS_ORIGINS` environment variable (comma-separated, e.g.
   `http://localhost:3000,https://your-app.vercel.app`) and redeploy the backend.
   The backend rejects state-changing requests (login, register, create, edit, delete) from origins not listed there.

## Troubleshooting

- **"Cross-site request origin is not allowed"** on login/register: add your frontend origin to the backend's `CORS_ORIGINS`.
- **Login works but the page bounces back to login**: make sure the frontend and backend are both using HTTPS in production, and `COOKIE_CROSS_SITE` is not set to `true` unless the frontend and backend are on different sites.
- **Pages show "Unexpected response format"**: `BACKEND_API_URL` is wrong or the backend is down. Check `https://finance-tracker-backend-pajn.vercel.app/api/v1/health`.
- **Changed `.env.local` but nothing changed**: restart `npm run dev`, or run `npm run build` again for `npm run start`.
