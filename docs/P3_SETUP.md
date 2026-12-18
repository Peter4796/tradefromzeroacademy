# P3 setup: database, environments and tests

Status: the code paths are implemented and tested against an in-process PostgreSQL (PGlite). A Neon project now exists, and its connection strings are in `.env.local`, but no migration has been applied to Neon yet, pending confirmation of the branch mapping. Database evidence is labelled "PGlite, not Neon" until then.

## Environments

| `APP_ENV` | Database used | Email | Notes |
|---|---|---|---|
| `development` (default) | `DATABASE_URL` if set, otherwise a local file database at `.local/pglite` | captured in an in-memory outbox (not sent) | `.local/` is git-ignored |
| `test` | `TEST_DATABASE_URL` for tests; the e2e server uses `.local/pglite-e2e` | captured in the outbox; `/api/test/outbox` is live | `/api/test/outbox` returns 404 in every other environment |
| `production` | `DATABASE_URL` is **required**; the app refuses to start without it | **not configured**: sending throws, and no email is sent | No public deployment is authorised yet |

`parseEnv` refuses a `TEST_DATABASE_URL` that equals `DATABASE_URL` when `APP_ENV=test`, so the tests cannot run against the development or production database.

## Founder action: create a Neon development branch

Do this yourself. Nothing has been created on your behalf.

1. Sign in at https://console.neon.tech with your own account. Creating a Neon project may require choosing a plan; check the pricing shown there first. No paid plan has been approved.
2. Create a project named `tfz-development` (or similar). Do not use a production project.
3. Inside it, create a branch named `development` from the default branch. Use a separate branch named `test` if you want the automated tests to have their own database.
4. Open the branch's connection details, choose the **pooled** or direct string, and copy the `postgresql://…` URL.
5. Create `.env.local` in the project root (git-ignored) and add:

   ```
   APP_ENV=development
   DATABASE_URL=postgresql://…your development branch…?sslmode=require
   ```

6. Never paste the connection string into chat, issues, commits or screenshots. Never put it in `.env.example`.

Then, from the project root, with Node 22 selected:

```sh
source ~/.nvm/nvm.sh && nvm use 22
npm run db:migrate        # applies src/db/migrations to DATABASE_URL
```

`db:migrate` prints the error `DATABASE_URL is not set` if the variable is missing. It targets whatever database `DATABASE_URL` names, so check that value before you run it.

## Local development without Neon

Leave `DATABASE_URL` empty and run `npm run dev`. The app creates `.local/pglite` and applies the migrations on first use. This is a development convenience, not the target database, and its data stays on your machine.

## Tests

- `npm run typecheck`, `npm run lint`, `npm test` (unit and database integration on in-memory PGlite).
- `npm run test:e2e` starts the production build on port 3100 with `APP_ENV=test` and a separate file database.
- `npm run check` runs all of the above plus the production build.

Neon is covered by separate runs against the **test branch only** (`E2E_DATABASE=neon npx playwright test …` and `NEON_TEST=1 npx vitest run src/db/neon.integration.test.ts`). Both need `TEST_DATABASE_URL` in `.env.local`. Results are in `docs/TESTING.md`.

## Dependencies introduced in P3

`drizzle-orm`, `@neondatabase/serverless`, `ws`, `server-only`, `zod`; dev: `drizzle-kit`, `@electric-sql/pglite`, `tsx`. `npm audit --omit=dev` reports 0 vulnerabilities. The full audit reports four moderate findings in development tooling only (`drizzle-kit` and its `esbuild` development-server advisory). npm's suggested fix is a forced major-version change, so it was **not** applied. This is recorded as a limitation in the P3 checkpoint.

## Outstanding external dependencies

- Resend: approved. Sending domain, `RESEND_API_KEY` and `EMAIL_FROM` are not configured. Until they are, no email is sent.
- Production hosting, production database and DNS: not authorised.


## Update (2026-12-15)

The Neon project exists (Frankfurt, PostgreSQL 18) with production, development and test branches. The founder confirmed the endpoint mapping on 2026-12-16: development `ep-wild-waterfall-bg58hqqw`, test `ep-proud-glitter-bg8ny38e`, and neither belongs to production.

Migrations were applied to the **development and test branches** (`npm run db:migrate -- --target=dev` and `--target=test`). Re-running them is idempotent. `npm run db:verify -- --target=dev|test` reports `Schema matches reference: true` on both (fingerprint `ea59ed0470736889`: 33 tables, 198 columns, 276 constraints, 61 indexes). The production branch was not touched and no production string is used by any script.

`TEST_DATABASE_URL` is used only when `APP_ENV=test`. `src/db/client.ts` never falls back to the development database in that mode.

Email: Resend is approved. Delivery is off until `RESEND_API_KEY` and `EMAIL_FROM` are set and `EMAIL_DELIVERY=resend` (or `APP_ENV=production`) is in effect. Development and test always use the outbox unless `EMAIL_DELIVERY=resend` is set explicitly.


## P4 database step (2026-12-18)

Migration `0001_p4_journal` applied to the Neon development and test branches with `npm run db:migrate -- --target=dev|test`. Both verified with `db:verify` (schema matches the reference, fingerprint 0c3daca46cae653c). Production was not modified.
