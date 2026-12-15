# Esports App - Sprint 5

## Local user logs

Run `npm run dev` normally. The local backend automatically saves all Clerk accounts, including test accounts, to `logs/esports-users.log` on startup and every 30 seconds. A protected account request also schedules a refresh. `logs/user-events.log` records accounts first seen by the logger, email changes and database links. These are account observations, not a complete audit of every login attempt. Both files are ignored by Git and exclude passwords, secret keys and session tokens.

Use `npm run users:list` to refresh and print the same report manually. Logs show the database selected in `apps/backend/.env`: local PostgreSQL and hosted Neon are separate stores. The backend must be running locally for automatic files to update; Vercel cannot write files onto your laptop. A Clerk account can appear before it has an application User row. Optional backend settings are `USER_REPORT_LOGGING=false` to disable automatic reports and `USER_REPORT_INTERVAL_MS` to change the interval (minimum 10000 milliseconds).

For Clerk development testing, use emails such as `demo+clerk_test@example.com` and enter `424242` when asked for an email verification code, with Clerk Test mode enabled. A password prompt still requires the account's password. See [Clerk test emails](https://clerk.com/docs/guides/development/testing/test-emails-and-phones).

Node 22+, Prisma 6, Express, React and PostgreSQL. The Leaderboard theme and frontend architecture are unchanged.

## Local Setup

### Start locally (Windows PostgreSQL installed)

From the repository root, run `npm install`. Copy `apps/backend/.env.example` to `apps/backend/.env` and `apps/frontend/.env.example` to `apps/frontend/.env` only if those files do not exist.

Terminal 1:
```powershell
npm run db:local
```
This runs a separate development cluster on localhost:5433, outside OneDrive, in your Documents/Codex/esports-postgres-data folder. It does not change the installed PostgreSQL service on port 5432. Keep the terminal open. `PG_BIN` and `ESPORTS_PG_DATA` can override the executable and data paths.

Terminal 2:
```powershell
npm run db:setup
npm run dev
```
Frontend: http://localhost:5173. API: http://localhost:3000.

## Docker alternative (same database connection)

With Docker Desktop running, use `npm run db:up` instead of `npm run db:local`. Compose runs PostgreSQL 17 with a health check and a named volume. Stop the local instance before using Docker: both use port 5433.

`npm run db:down` stops the container without deleting its volume. `npm run db:local:stop` stops the native cluster. These are separate stores: switching between them does not transfer records automatically.

The example credentials are for this loopback-only development setup. For another PostgreSQL server, configure DATABASE_URL in apps/backend/.env.

## Database and architecture

Component → useLeaderboard → frontend service → API repository → Express route → validation/controller → Prisma service → PostgreSQL.

Game and Player each have many Scores. Score stores gameId and playerId, with one score per player/game. Rankings are calculated. Loading, pending writes, validation, duplicate conflicts and failures remain visible in the existing UI.

`npm run db:setup` generates the client, applies committed PostgreSQL migrations and seeds only an empty catalogue. Explicit seed/import IDs reset PostgreSQL sequences so later inserts receive unused IDs. `npm run db:migrate -- --name description` creates future migrations; `npm run db:studio` opens Prisma Studio.

The previous SQLite database is left untouched. Its migrations are archived under apps/backend/prisma/legacy-sqlite-migrations and are not applied to PostgreSQL. An existing JSON export can be transferred to an empty migrated database with:
```powershell
npm exec -w @esports/backend -- tsx prisma/importSqlite.ts "path/to/export.json"
```
Import before db:setup seeds an empty database; use prisma generate and prisma migrate deploy first. Imports are transactional and refuse to overwrite existing records.

## Checks
```powershell
npm run build
npm run lint
npm test
```
Set TEST_DATABASE_URL to a separate database with a name ending in _test (different from DATABASE_URL). Create it first using PostgreSQL/pgAdmin. The backend test runner applies migrations and seeds that test database, then verifies signed sessions using temporary signing keys. Run database setup and keep PostgreSQL running before testing. API tests create unique records and clean them up; they check CRUD, validation, conflicts and persistence using another connection and an API restart. Manually add/edit a score, refresh, then delete and refresh again.

### Clerk environment
Use the existing **E-Sports App** development instance in Clerk, not the Pixell River Labs app. In apps/frontend/.env set VITE_CLERK_PUBLISHABLE_KEY and VITE_API_BASE_URL=http://localhost:3000. In apps/backend/.env set CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, DATABASE_URL, PORT=3000 and FRONTEND_URL=http://localhost:5173. Copy values from Clerk > API keys; the two publishable keys must match. Keep all .env files private and restart both apps after changing them.

Guests can browse Dashboard streams and all rankings. Clerk provides email registration/sign-in and UserButton sign-out. POST/PUT/DELETE scores and GET /api/v1/scores/mine require a verified session token. A token travels from useLeaderboard through the service/repository as a Bearer header. The backend maps Clerk's verified userId to User.clerkId, then filters Score.ownerId by User.id. Body-supplied ownership is rejected. Only the owner may update/delete a score. Existing seed scores stay unowned and read-only; migration never assigns demo records to the first person who signs in.

The shared request adapter also supplies the active token to Profile and administrative requests. Repository caches clear when the account changes; responses from the previous session are discarded. Personal stats use PersonalStat.userId -> User.id. Dashboard favourites use UserGame.userId -> User.id and UserGame.gameId -> Game.id. Apply the corresponding feature frontend folder after Shared. Legacy demo stats keep a null userId and are not returned as private user data. Stream/catalogue writes require a signed admin claim (sessionClaims.metadata.role = admin); regular accounts cannot change them. The old demo Admin navigation is removed. No admin claim is granted by the UI.

Migrations are incremental: application User table, nullable Score.ownerId FK, PersonalStat.userId FK, then the UserGame join table. User.id is the application PK; clerkId is the unique external authentication ID. Score also retains Game/Player FKs and the existing unique game/player rule. Passwords are managed only by Clerk.

### Manual feature check
Browse rankings signed out: no add/edit/delete controls. Sign in and add a score with a unique player name and a whole number above 500. Select Show only my scores; edit, refresh, and verify the score remains saved. Sign out and use a second account: the first account's entries remain public but read-only. The second account's My scores list must be empty until it adds its own entry. A revoked/expired session must not be able to write. Demo records are always read-only.

### Hosting
For deployment also set VITE_CLERK_PUBLISHABLE_KEY, CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY on Vercel, using the same Clerk instance. FRONTEND_URL must list the exact deployed frontend origins separated by commas. Apply the committed migrations to the intended hosted database before deploying the new code. Never use the test database URL for a deployment. Local changes do not update Vercel automatically until pushed/deployed.

Reference: instructor's [front-and-backend branch](https://github.com/ScottWachal/Monster-React-Prisma/tree/front-and-backend), which uses PostgreSQL and Docker Compose. This project retains Prisma 6 rather than requiring a Prisma 7 upgrade.
## Vercel deployment

vercel.json serves apps/frontend/dist and routes /api requests to api/index.ts,
which exports the existing Express app. npm run vercel-build generates Prisma
Client before compiling. The production frontend uses same-origin API requests;
the local VITE_API_BASE_URL setting still supports a separate local API.

Set an encrypted DATABASE_URL on the Vercel project to a hosted PostgreSQL
instance. Never put it in a VITE variable. Cloud database migrations and initial
seeding are separate administrative steps; the build does not reset or seed data.
Use a direct database connection for migrations and a pooled URL for runtime.

The dedicated hosted demo database is the esports-sprint4 Neon free-plan project.
The native local database and Docker volume remain separate from it. Deleting a
Git branch does not remove its components or merge newer code into main.

Profile now creates its repository/service for the current Clerk session and returns private, no-store API responses. Profile ownership uses the shared application User FK; the verified Clerk identity is never accepted from request bodies.
