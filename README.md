# Keepr

A secure personal file vault. Register, log in, upload files, keep them
private by default, and share a link when you want to.

## Tech stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui
- PostgreSQL via Prisma ORM
- AWS S3 - browser uploads directly via presigned URLs, never proxied through the server
- Custom JWT auth (access + refresh), httpOnly cookies, bcrypt
- Zod validation, pino structured logging (JSON, same format in dev and production)

## Getting started

Requirements: Node 20+, Docker (for local Postgres).

```bash
npm install
cp .env.example .env.local   # fill in the secrets (see comments in the file)
make dev
```

`make dev` frees port 3000 if busy, clears the `.next` cache, starts
Postgres, and runs the app. Open http://localhost:3000.

Other commands: `make stop`, `make db-up`, `make db-down`, `npm run prisma:migrate`.

## How it works

- **Auth**: short-lived access token + long-lived refresh token, both
  httpOnly cookies. `src/proxy.ts` guards `/dashboard`, silently rotating an
  expired access token via the refresh token before falling back to
  `/login`. CSRF double-submit cookie on every mutating request.
- **Uploads**: client asks for a presigned S3 URL, uploads directly to S3,
  then the server confirms via `HeadObject` + a magic-byte sample (never
  trusts the client's declared MIME type) before marking the file live.
- **Sharing**: a public file gets a random share token; `/s/:token` and its
  API are unauthenticated but only ever serve files explicitly marked public.
- Every API response is `{ data, message? }` on success or
  `{ error: { code, message, fields? } }` on failure.

## Environment variables

See `.env.example` for the full list. Nothing is hard-coded - everything is
read from `process.env` via `src/lib/env/{server,public}.ts`, validated with
Zod, and fails with a generic client error (detail goes to server logs only)
if something required is missing. The app runs fine with no AWS keys set at
all; only routes that actually touch S3 fail, and only when called.

## Design system

Every color, font, and radius lives in `src/app/globals.css` as a Tailwind
v4 `@theme` block. Components only reference tokens (`bg-primary`,
`font-display`, `rounded-2xl`, ...), never a raw hex code - the whole app's
look changes from that one file. A dark palette exists under `.dark`,
dormant until a toggle is added.

## Deploying (Vercel)

1. Push to a git repo, import it into Vercel.
2. Provision Postgres (Neon, Supabase, or Vercel Postgres) and get its connection string.
3. In the Vercel project's Environment Variables, set everything from
   `.env.example`: `DATABASE_URL` (from step 2), `JWT_ACCESS_SECRET`,
   `JWT_REFRESH_SECRET`, `CSRF_SECRET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`,
   `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET_NAME`.
4. Run `npx prisma migrate deploy` once against the production `DATABASE_URL`.
5. Add the deployed domain to the S3 bucket's CORS `AllowedOrigins`.
6. Deploy. Logs are visible in Vercel's Runtime Logs tab (stdout is captured automatically, no file involved).

## Known limitations

- Rate limiting is in-memory, per-process - fine for one server, not
  consistent across serverless instances (would need Redis/Upstash for that).
- No multipart upload - a single presigned PUT already covers well past the
  100MB requirement, so resumable/parallel-part upload wasn't built.
- No automated tests yet.
