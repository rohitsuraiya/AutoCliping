# AI Video Clipper Bot

A Telegram bot SaaS that uses AI to extract viral short clips from long videos, with a full admin panel for managing users, jobs, and broadcasts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server + Telegram bot (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `TELEGRAM_BOT_TOKEN` — Telegram bot token from @BotFather

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Bot: grammy (Telegram bot framework) — externalized in esbuild (not bundled)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Admin UI: React + Vite + shadcn/ui + recharts

## Where things live

- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema/users.ts` — users table
- `lib/db/src/schema/jobs.ts` — clip jobs table
- `artifacts/api-server/src/lib/bot.ts` — full Telegram bot with all flows and inline keyboards
- `artifacts/api-server/src/routes/` — users, jobs, stats, broadcast route handlers
- `artifacts/admin/src/` — React admin panel (Dashboard, Users, Jobs, Broadcast pages)

## Architecture decisions

- grammy is externalized in esbuild (`external: ["grammy"]`) because it uses dynamic native platform module loading that esbuild can't bundle
- grammy must be in `dependencies` (not devDependencies) so it's available at runtime when externalized
- Bot uses grammy sessions stored in-memory for multi-step clip creation flow (URL → style → length → options → confirm)
- Bot simulates the processing pipeline with a 2-second delay and generates a random clip count (real video processing would replace this)
- Admin panel calls the API server at `/api/*` — no auth on the admin panel (add auth for production)

## Product

- **Telegram Bot**: Full SaaS clip creation flow with inline keyboards — paste a video URL, pick style/length/face tracking/reframe/captions/format/quantity, see a summary, confirm, and get clips back
- **Admin Dashboard**: Live stats (users, clips, jobs), 14-day activity chart, user management (grant premium, ban users), job tracking with status filters, and broadcast messaging to all or premium users
- **Bot commands**: `/start` and `/menu` open the main menu

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- grammy MUST remain in both `dependencies` AND in the `external` array in `build.mjs`
- Bot session state is in-memory — restarting the server resets all in-progress clip creation flows
- The clip processing is a simulation — a real pipeline (yt-dlp, ffmpeg, Whisper, etc.) would replace the setTimeout in `bot.ts`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
