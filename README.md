# Janut Simulator

Janut Simulator is a visual workflow simulation tool, process flow simulator, and system logic modeler. You build actors, branches, loops, parallel paths, and data stores as a flowchart. You run the flow step by step. You watch tokens move and state change. You can check invariants, record a video, and share a link.

## Features

- Visual editor for flowcharts
- Step-by-step simulation with playback controls
- Entities and data stores with state
- Invariants that must stay true at each step
- Fork and edit shared models
- Public share links stored in the database
- Dashboard for saved simulations
- Video recording of a run
- Documentation and About pages
- SEO tags, favicon, sitemap, and robots.txt
- MCP server for AI agents

## Tech stack

- Next.js 16.5 (App Router) and React 19
- TypeScript
- Tailwind CSS v4
- Zustand
- Prisma ORM 7 with PostgreSQL
- NextAuth (Auth.js v5) with Google (Gmail) and GitHub sign-in
- Inngest for background email delivery
- React Email templates sent through Nodemailer, with Mailpit as the local email inbox
- PostHog for analytics

## Getting started

Prerequisites: Node.js and npm. A PostgreSQL database is needed for accounts and saved simulations.

1. `npm install` (this also runs `prisma generate`)
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Run the database migration: `npm run db:deploy` (or `npm run db:migrate` for a new local database).
4. `npm run dev`

The dev server runs on port 3000.

### Run the local Docker stack

The Compose stack builds the app image and starts PostgreSQL, the local Inngest
Dev Server, and Mailpit. Copy `.env.example` to `.env.local`, set `AUTH_SECRET`
and the OAuth credentials you use, then run:

```sh
docker compose up --build
```

Open the app at `http://localhost:3000`, the Inngest dashboard at
`http://localhost:8288`, and the Mailpit inbox at `http://localhost:8025`.
New accounts enqueue a welcome email, and password reset requests enqueue a
six-digit code that expires after 15 minutes. Mailpit captures both messages
locally instead of delivering them to real recipients.

The app container uses the Compose PostgreSQL database and runs committed
migrations at startup. The local database is persisted in the
`janut-postgres` Docker volume.

## Environment variables

Set these in `.env.local`:

- `DATABASE_URL` - PostgreSQL connection string for Prisma
- `DIRECT_URL` - direct or session-pooler PostgreSQL URL for Prisma migrations; required when `DATABASE_URL` uses Supabase's transaction pooler
- `AUTH_SECRET` - NextAuth secret. Create one with `npx auth secret`
- `AUTH_URL` - public site origin, for example `http://localhost:3000`
- `AUTH_GOOGLE_ID` - Google OAuth client ID
- `AUTH_GOOGLE_SECRET` - Google OAuth client secret
- `AUTH_GITHUB_ID` - GitHub OAuth client ID
- `AUTH_GITHUB_SECRET` - GitHub OAuth client secret
- `INNGEST_DEV` - Inngest Dev Server URL (`http://localhost:8288` outside Compose)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` - SMTP connection settings
- `SMTP_USER`, `SMTP_PASSWORD` - SMTP credentials, if required
- `MAIL_FROM` - sender name and email address
- `SITE_URL` - public site origin used in share links and MCP responses
- `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` - PostHog project token (optional)
- `NEXT_PUBLIC_POSTHOG_HOST` - PostHog host (optional)

For Google OAuth, add this authorized redirect URI:

`{AUTH_URL}/api/auth/callback/google`

For GitHub OAuth, add this callback URL:

`{AUTH_URL}/api/auth/callback/github`

In production, set `AUTH_URL` and `SITE_URL` to `https://janut.vercel.app`. The MCP OAuth metadata and callback URLs use these values.

Make a user admin by updating their row in the database:

```sql
update "users" set is_admin = true where email = 'you@example.com';
```

## Scripts

- `npm run dev` - start the Next.js dev server
- `npm run build` - generate the Prisma client and build the app
- `npm run start` - start the production server
- `npm run lint` - run TypeScript type checks
- `npm test` - run the test suite
- `npm run db:generate` - regenerate the Prisma client
- `npm run db:migrate` - create and apply a development migration
- `npm run db:deploy` - apply committed migrations
- `npm run db:push` - push the schema without a migration
- `npm run db:studio` - open Prisma Studio

## Routes

- `/forgot-password` and `/reset-password` - request and apply a password reset code
- `/` - landing page
- `/workflow-simulation` - workflow simulation tool landing page
- `/process-simulation` - process simulation software landing page
- `/system-logic-modeling` - system logic modeling landing page
- `/learn` - guides hub
- `/learn/:slug` - workflow and process simulation guides
- `/use-cases/bank-transfer-simulation` - bank transfer simulation use case
- `/use-cases/inventory-management-simulation` - inventory management simulation use case
- `/use-cases/order-fulfillment-simulation` - order fulfillment simulation use case
- `/docs` - documentation
- `/about` - about page
- `/faq` - FAQ page
- `/contact` - contact page
- `/mcp` - MCP setup guide
- `/privacy` - privacy policy
- `/terms` - terms of service
- `/dashboard` - saved simulations for the signed-in user
- `/profile` - account profile, profile editing, and account deletion
- `/admin` - admin dashboard (admin users only)
- `/simulator` - workspace
- `/simulator/:id` - open one simulation
- `/s/<slug>` - open a public shared simulation (`/simulator?share=<slug>` redirects here)
- `/simulator?flow=<encoded>` - open a model from a long share link

Next.js renders each route in `src/app`. Public page metadata, canonical URLs, structured data, and sitemap entries come from `src/data/seoPages.ts`. Long-form page content lives in `src/data/contentPages.ts`. The old URL redirects live in `src/proxy.ts`; new public routes must also be listed in `src/data/seoPages.ts` so the redirect logic recognizes them.

## Data and authentication

- Authentication uses NextAuth (Auth.js) with Google and GitHub OAuth providers and the Prisma adapter. Sessions and accounts are stored in the database.
- Simulations, users, and MCP tokens are stored in PostgreSQL through Prisma (`prisma/schema.prisma`).
- Client code reads and writes data through Next.js route handlers in `src/app/api/`.

## API routes

- `/api/auth/[...nextauth]` - NextAuth sign-in and callback routes
- `/api/inngest` - Inngest function registration endpoint
- `/api/auth/request-password-reset` and `/api/auth/reset-password` - password reset code flow
- `/api/profile` - read, update, and delete the signed-in user's account
- `/api/simulations` - list and save simulations
- `/api/simulations/[id]` - delete a simulation
- `/api/simulations/[id]/share` - publish or unpublish a share link
- `/api/share/[slug]` - read a public shared simulation
- `/api/admin` - admin dashboard data
- `/api/admin/simulations/[id]` - unpublish or delete any simulation (admin)
- `/api/mcp` - Streamable HTTP MCP endpoint (OAuth access tokens or personal bearer tokens)
- `/api/mcp/tokens` - create and list MCP bearer tokens
- `/api/oauth/register` - dynamic client registration for MCP apps (RFC 7591)
- `/api/oauth/authorize` - consent form handler for the OAuth flow
- `/api/oauth/token` - OAuth token and refresh endpoints (PKCE S256)
- `/api/oauth/connections` - list and revoke OAuth apps connected to the signed-in user
- `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server` - OAuth discovery metadata

## MCP server

The Streamable HTTP MCP endpoint is `https://janut.vercel.app/api/mcp`.

**OAuth clients (ChatGPT, Claude, Claude Code, Cursor):** add only the endpoint URL. The server returns a 401 challenge with OAuth metadata. The client registers itself, opens `/oauth/authorize`, and asks the user to sign in with Google, GitHub, or email, then allow access. Janut issues a short-lived access token and a rotating refresh token. Approved apps appear in the dashboard under **MCP access → Authorized AI apps**, where the user can revoke them.

**Manual bearer tokens:** sign in, open the dashboard, and create an MCP token under **MCP access**. Send the token as an `Authorization: Bearer` header in your MCP client config:

```json
{
  "mcpServers": {
    "janut-simulator": {
      "url": "https://janut.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_MCP_TOKEN"
      }
    }
  }
}
```

Only the SHA-256 hash of each token is stored. You can revoke a token from the dashboard at any time. Tools act only on the flows of the token owner. They can create, list, load, update, validate, lay out, share, and delete flows. `run_flow` is a dry run and never sends HTTP requests from the server.

For setup steps, see the public [MCP setup guide](/mcp).

## AI-generated simulations

You can ask an AI to write a simulation as JSON. See `AI_SIMULATION_FORMAT.md` for the schema and a prompt. Paste the JSON into the simulator with the **Scene JSON** modal. The modal checks the JSON before loading it.

## Project structure

- `src/app` - Next.js routes, layouts, API handlers, sitemap, robots
- `src/components` - UI components
- `src/screens` - page components (one folder per area)
- `src/store` - Zustand stores
- `src/lib` - shared helpers and server data helpers
- `src/engine` - simulation and video recording
- `src/data` - templates and SEO page list
- `prisma` - Prisma schema and migrations
- `public` - static assets
- `tests` - test files

## License

Proprietary. All rights reserved. See `LICENSE`.
