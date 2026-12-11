# المكتب الافتراضي الذكي (AI Virtual Office)

Arabic RTL virtual office with AI employees, durable Postgres chats/tasks, and **username/password login** — works on a direct URL without Cursor sign-in.

## Features

- Interactive Arabic RTL office floor + employee chat/execute
- Shared Postgres for messages, tasks, and task progress (% / start / ETA / end) across devices
- Password session cookie (`ADMIN_USER` + `ADMIN_PASSWORD_HASH`) — no Cursor identity required
- Optional Cursor identity still accepted when hosted on Cursor Apps

## Deploy on Vercel (recommended)

1. **Create a Postgres database** (Neon, Vercel Postgres, or Supabase) and copy the connection string.
2. **Import the repo** into [Vercel](https://vercel.com/new) → Framework: Next.js.
3. **Set environment variables** (Project → Settings → Environment Variables):

| Variable | Required | How to set |
|----------|----------|------------|
| `DATABASE_URL` | yes | Paste the Postgres URL from Neon/Vercel/Supabase. Never commit it. |
| `DATABASE_URL_UNPOOLED` | recommended (Neon) | Direct/non-pooler URL for migrations. |
| `ADMIN_USER` | yes (independent login) | Choose your username (e.g. `matez`). |
| `ADMIN_PASSWORD_HASH` | yes | Generate locally (see below). Paste the hash only — never the raw password. |
| `SESSION_SECRET` | recommended | Long random string (`openssl rand -hex 32`). |
| `AI_API_KEY` | for real AI | Gemini API key. |
| `AI_BASE_URL` | optional | Default Gemini OpenAI-compatible base. |
| `AI_MODEL` | optional | e.g. `gemini-3.6-flash`. |

4. **Generate the password hash on your machine** (do not paste the password into chat or the repo):

```bash
node scripts/hash-password.mjs "your-strong-password"
```

Copy the single printed line into `ADMIN_PASSWORD_HASH`.

5. **Deploy.** Build command runs migrations automatically:

```text
prisma generate && next build && node scripts/migrate.mjs
```

6. Open the Vercel URL → login with `ADMIN_USER` + your password → office data persists across devices.

### Local development

```bash
cp .env.example .env.local
# Fill DATABASE_URL (local Docker Postgres or Neon), ADMIN_*, AI_*
npm install
npm run db:migrate
npm run dev
```

```bash
# Optional local Postgres
docker run --name office-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=office -p 5432:5432 -d postgres:16
# DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/office"
```

## Auth model

- **Password session:** `POST /api/auth/login` sets an HttpOnly cookie. `requireOwner` accepts this cookie and **does not** call Cursor `requireIdentity`.
- **Cursor identity:** still works if the app is behind Cursor Apps private/team gate and no password session is present.
- Secrets only — never hardcode passwords in source.

## Cursor Apps (optional)

If you still publish via Cursor Apps, `cursor-app.json` declares `{ "database": "postgres" }` so the platform provisions `DATABASE_URL`. Bind the same `ADMIN_*` / `AI_*` secrets there. Prefer Vercel (or similar) for full independence from Cursor sign-in; for a public Cursor publish you can also use the password gate.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run build` | Generate Prisma client, Next build, apply SQL migrations |
| `npm run db:migrate` | Apply `migrations/*.sql` when `DATABASE_URL` is set |
| `npm run db:seed` | Seed empty office (also auto-seeds on first request) |
| `node scripts/hash-password.mjs` | Create `ADMIN_PASSWORD_HASH` |

## Task progress across devices

`Task` rows store `progressPercent`, `progressLabel`, `etaSeconds`, `startedAt`, and `completedAt`. Opening an employee on another device restores the progress bar from the server (localStorage remains an optional chat cache only).
