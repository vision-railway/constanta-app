# AGENTS.md

## Stack
- Next.js (App Router) + TypeScript, Tailwind, Supabase.
- Local: Supabase CLI. Prod: hosted Supabase + Vercel.
- Package manager: pnpm only (use `pnpm dlx`, never npx/npm/yarn).
- Lint/format: Biome only (see biome.json). No ESLint or Prettier.

## Commands
- `pnpm dev` / `pnpm build`
- `pnpm biome check .` 
- `pnpm tsc --noEmit`
- `supabase start` / `supabase db reset` (local only)
- `supabase gen types typescript --local --schema app > src/types/database.ts`

## Rules
- Do not add packages without asking.
- Schema changes go in new migrations under supabase/migrations. Never edit applied migrations.
- Every new table must have RLS enabled and policies.
- Never run supabase commands against the hosted project without asking.
- Never commit .env files, service role keys, or production connection strings.
- Server-only secrets stay out of client components and NEXT_PUBLIC_ variables.
- Server code uses the server Supabase client, client components use the browser client.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
