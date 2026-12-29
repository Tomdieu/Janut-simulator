# Janut Simulator

Janut Simulator is a visual flow and system logic modeler. You build actors, branches, loops, and data stores as a flowchart. You run the flow step by step. You watch tokens move and state change. You can check invariants, record a video, and share a link.

## Features

- Visual editor for flowcharts
- Step-by-step simulation with playback controls
- Entities and data stores with state
- Invariants that must stay true at each step
- Fork and edit shared models
- Public share links stored in Supabase
- Dashboard for saved simulations
- Video recording of a run
- Documentation and About pages
- SEO tags, favicon, and sitemap

## Tech stack

- React 19 and TypeScript
- Vite
- React Router
- Tailwind CSS v4
- Zustand
- Clerk for sign-in
- Supabase for data
- PostHog for analytics

## Getting started

Prerequisites: Node.js and npm.

1. `npm install`
2. Copy `.env.example` to `.env.local`.
3. Fill in the environment variables.
4. `npm run dev`

The dev server runs on port 3000.

## Environment variables

Set these in `.env.local`:

- `VITE_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Supabase publishable key
- `VITE_POSTHOG_PROJECT_TOKEN` - PostHog project token (optional)
- `VITE_POSTHOG_HOST` - PostHog host (optional)

Sign-in and saved simulations need Clerk and Supabase. PostHog is optional.

For the MCP server, also set these **server-only** environment variables in Vercel:

- `CLERK_SECRET_KEY` - verifies signed-in users when they create or revoke MCP tokens
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - server-side database access; never expose this as a `VITE_*` variable
- `SITE_URL` - public site origin used in generated share URLs
- `CLERK_AUTHORIZED_PARTIES` - comma-separated allowed Clerk token origins (production URL and local URL)

Apply `supabase/migrations/20261229100000_mcp_api_tokens.sql` to the Supabase project before using MCP. The migration creates a private token table; its rows are only accessed by the server-side service role.

## Scripts

- `npm run dev` - start the dev server
- `npm run build` - generate the sitemap and build the app
- `npm run preview` - preview the production build
- `npm run lint` - run TypeScript type checks
- `npm run sitemap` - regenerate `public/sitemap.xml` and `public/robots.txt`

## Routes

- `/` - landing page
- `/docs` - documentation
- `/about` - about page
- `/dashboard` - saved simulations for the signed-in user
- `/simulator` - workspace
- `/simulator/:id` - open one simulation
- `/simulator?share=<slug>` - open a public shared simulation
- `/simulator?flow=<encoded>` - open a model from a long share link

## Services

Sign-in uses Clerk. Data uses Supabase.

To connect them:

1. Activate the Supabase integration in the Clerk dashboard.
2. Add Clerk as a third-party auth provider in the Supabase dashboard.
3. Use the Clerk domain `intent-wahoo-2269.clerk.accounts.dev` for this project.

Row Level Security uses the Clerk user ID as text.

## Deployment

The app deploys to Vercel. `api/mcp.ts` and `api/mcp/tokens.ts` are Vercel Node.js functions; the SPA rewrite must not replace these API routes.

The build runs the sitemap generator before Vite. The page list lives in `src/data/seoPages.ts`.

## MCP server

The Streamable HTTP MCP endpoint is `https://janut-simulator.vercel.app/api/mcp`. Sign in, open **Dashboard → MCP access**, and create a token. The full token is shown only once; store it as a secret in your MCP client's configuration:

```json
{
  "mcpServers": {
    "janut-simulator": {
      "url": "https://janut-simulator.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer <your-token>"
      }
    }
  }
}
```

Tokens can be revoked from the dashboard. MCP tools can create, list, load, update, validate, lay out, share, and delete flows belonging to the token owner. `run_flow` is a dry run and never sends HTTP requests from the server.

## AI-generated simulations

You can ask an AI to write a simulation as JSON. See `AI_SIMULATION_FORMAT.md` for the schema and a prompt. Paste the JSON into the simulator with the **Scene JSON** modal. The modal checks the JSON before loading it.

## Project structure

- `src/components` - UI components
- `src/store` - Zustand stores
- `src/lib` - shared helpers
- `src/engine` - simulation and video recording
- `src/data` - templates and SEO page list
- `scripts` - build scripts
- `public` - static assets

## License

Not specified.
