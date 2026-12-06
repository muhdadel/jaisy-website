# Jaisy CMS architecture

The public marketing site and the `/admin` CMS share one Next.js app and one
PostgreSQL database. Presentation stays in React components. Persistence stays
in Prisma repositories. Route handlers never talk to Prisma directly.

```
Route Handler  →  Service  →  Repository  →  Prisma  →  PostgreSQL
                     ↑
              Zod validation
```

Public pages call `@/lib/data`. When `DATABASE_URL` is set those getters read
Postgres. When it is not set (GitHub Pages static export) they keep using the
original typed content modules so the live static site does not break.

## Why Postgres + Prisma

Projects, services, and industries are relational. A project can appear in Our
Work, a service's related work, an industry gallery, and Latest Work without
duplicating rows. Prisma matches the Phase 2 plan already written into
`PROMPT.md` and `@/lib/data`.

SQLite is not used in production. Media files are not stored as base64.

## Hosting

| Environment | App | Database | Media |
| --- | --- | --- | --- |
| Local | `next dev` | Docker Postgres on port **5433** (`docker compose up -d`) | `./storage/uploads` |
| Production | Node host (Vercel or similar) | Neon / Supabase Postgres | S3-compatible bucket (`STORAGE_DRIVER=s3`) |
| GitHub Pages | Static export only | Not available | Not available |

GitHub Pages cannot run `/admin`, login, uploads, or draft/publish. The Pages
build parks `src/app/api` and `src/app/admin` so the public site still deploys.

## Authentication

Custom database sessions, not JWTs.

- Passwords hashed with bcrypt (12 rounds).
- Session token is a 32-byte random value; only the SHA-256 hash is stored.
- Cookie: `jaisy_session`, httpOnly, SameSite=Lax, Secure in production.
- Logout deletes the session row, so the cookie cannot be reused.
- Login is rate-limited: 5 failed attempts per email/IP per 15 minutes.
- Mutating admin requests check the Origin header.
- Roles: **Super Admin** (users + settings + everything) and **Editor**
  (content, projects, media). Enforced in services, not only in the UI.
- No public registration. The first Super Admin is created by `npm run db:seed`
  from `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`. Those variables are
  ignored after an admin already exists.

## Publishing

- List entities (`Project`, `Service`, `Industry`) have `DRAFT | PUBLISHED | ARCHIVED`.
  The public site only reads `PUBLISHED` (+ `visible`).
- Page sections store `publishedPayload` (live) and `draftPayload` (working copy).
  Save draft writes the draft JSON. Publish copies it to the live payload.

## Media

`MediaAsset` stores URL, storage key, mime, size, dimensions/duration when
known, alt, and caption. Files live on disk (local) or object storage (s3).
`MediaUsage` records where a file is referenced so delete can be blocked.

Seeded portfolio/client artwork keeps serving from `/work/*` and `/clients/*`.
New uploads go to `/api/public/media/*` (local) or the public bucket URL (s3).

## Local setup

```bash
cp .env.example .env
cp .env.example .env.local
# set AUTH_SECRET, INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD
docker compose up -d
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open `/admin/login` with the seed credentials.

Prisma CLI reads `.env`. Next.js also reads `.env.local`. Keep `DATABASE_URL`
and `AUTH_SECRET` in both, or only in `.env`.

## Tests

```bash
npm test
```

Critical unit tests cover password policy, role permissions, and upload
validation. API routes stay thin so services can be tested without HTTP.
