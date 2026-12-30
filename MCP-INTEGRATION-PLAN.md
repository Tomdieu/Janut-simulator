# MCP Integration Plan for Janut Simulator

## Overview

This plan defines the implementation of Model Context Protocol (MCP) integration for Janut Simulator, enabling AI clients (Claude, ChatGPT, Cursor, etc.) to connect and create/edit simulations in the user's account.

**Architecture**: Streamable HTTP MCP endpoint at `/api/mcp` using `@modelcontextprotocol/sdk`, running on Vercel serverless functions.

**Goals**:
- Expose MCP tools for flow scene management
- Authenticate MCP clients with user-managed personal access tokens
- Enforce owner filtering for every MCP database operation
- Preserve existing UI/features and tree-layout behavior
- Support dry-run/mock-only `run_flow` due to external API calls
- Enable draft/revision flow so AI edits don't silently overwrite user canvas changes

---

## 1. Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@modelcontextprotocol/sdk` | `^1.32.3` | MCP server/client SDK |
| `zod` | `^3.25.76` | Schema validation for MCP payloads |

Both installed via `npm install --legacy-peer-deps @modelcontextprotocol/sdk@1.32.3 zod@3.25.76 --save`.

**Status**: ✅ Installed and configured.

---

## 2. Authentication & Authorization

### Personal Access Tokens (PATs)

- Users generate tokens from Dashboard → "MCP access"
- Tokens are random opaque strings; only their SHA-256 hashes are stored
- Clerk session JWTs are verified when a user creates or revokes an MCP token
- MCP tokens resolve to a Clerk user ID; database operations are owner-filtered

### Token Management UI

- **Create token**: Named token (shown once in Dashboard)
- **List tokens**: Name, creation date, last used
- **Revoke token**: Delete button per token
- **Connection instructions**: MCP endpoint and client bearer-token setup in README

### Environment Variables (server-side only)

| Variable | Description |
|----------|-------------|
| `CLERK_SECRET_KEY` | Verifies the signed-in user who creates or revokes MCP tokens |
| `SUPABASE_URL` | Supabase project URL for server-side MCP data access |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key used for owner-filtered MCP operations |
| `CLERK_AUTHORIZED_PARTIES` | Allowed origins for Clerk session tokens |
| `SITE_URL` | Your Vercel domain (e.g., `https://janut.vercel.app`) |

Do NOT expose these as `VITE_*` client variables.

**Status**: Server-only variables are documented in `.env.example`.

### RLS Policies (Supabase)

The browser continues to use the existing Clerk-backed RLS policies. MCP uses a server-only service role, so each MCP operation explicitly filters by the verified token owner's Clerk ID. The MCP token table has RLS enabled and grants access only to `service_role`.

**Status**: Token table migration added; apply it to the Supabase project before deployment.

---

## 3. MCP Tool Surface

| Tool | Description | Parameters | Return |
|------|-------------|------------|--------|
| `get_flow_schema` | Returns the canonical flow schema (nodes, edges, validation) | None | Schema description with node/edge types |
| `validate_flow` | Validates a flow scene JSON | `scene: any` | `{ ok: boolean; errors: string[]; scene?: Scene }` |
| `create_flow` | Creates and persists a new blank simulation | `title?: string; flowchartType?: FlowchartType` | `{ scene: Scene }` |
| `update_flow` | Validates and replaces an owned simulation | `sceneId: string; scene: Scene` | `{ scene: Scene }` |
| `get_flow` | Read a simulation by ID | `sceneId: string` | `{ scene: Scene }` |
| `list_flows` | List user's simulations | None (optionally `cursor?: string; limit?: number`) | `{ scenes: Scene[]; nextCursor?: string }` |
| `layout_flow` | Compute horizontal tree layout | `scene: Scene` | `{ positions: Record<string,{x,y}>; layers: string[][] }` |
| `run_flow` | Dry-run/mock execution of a scene | `scene: Scene; options?: { forceMock?: boolean }` | `{ stepRecords: SimulationStepRecord[]; executedCount: number; mockedCount: number; issues: ValidationIssue[] }` |
| `share_flow` | Publish an owned simulation | `sceneId: string` | `{ success: boolean; slug: string; url: string }` |
| `change_flow_id` | Copy an owned simulation to a new id and delete the old id | `sceneId: string; newSceneId?: string` | `{ previousSceneId: string; scene: Scene }` |
| `delete_flow` | Delete an owned simulation | `sceneId: string` | `{ success: boolean }` |

All tools use the MCP SDK's **Streamable HTTP** transport and standard MCP JSON-RPC requests.

**Status**: Tools are registered through MCP `tools/list` and `tools/call`.

---

## 4. File Layout

```
src/
  lib/
    mcp/                          # MCP shared server modules
      backend.ts                  # Clerk verification, token hashes, Supabase service client
      service.ts                  # Owner-filtered simulation operations
      flowSchema.ts               # Zod schemas for tools
      validation.ts               # validateScene wrapper
      layout.ts                   # computeHorizontalTreeLayout wrapper
      compiler.ts                 # SimulationCompiler dry-run wrapper
    supabase.ts                   # Already exists; add service-role helper
api/
  mcp.ts                          # Vercel Streamable HTTP endpoint /api/mcp
  mcp/tokens.ts                   # Clerk-authenticated token lifecycle endpoint
tests/
  mcp.test.ts                     # MCP handshake, discovery, and tool call tests
README.md                         # Updated with MCP section
.env.example                      # Added MCP env vars
MCP-INTEGRATION-PLAN.md         # This file - implementation plan
```

**Status**: Implemented in `api/mcp.ts` and `src/lib/mcp/`. MCP tokens are stored hashed in Supabase and can be created or revoked from the dashboard.

---

## 5. Implementation Phases

### Phase 1: Dependencies & Config ✅
- [x] Install `@modelcontextprotocol/sdk`, `zod`, and `@clerk/backend`
- [x] Document server-only Clerk and Supabase credentials
- [x] Expose API routes as Vercel functions, separate from SPA routes

### Phase 2: Server-Side Shared Modules ✅
- [x] `src/lib/mcp/backend.ts` — Clerk verification, token hashes, Supabase service client
- [x] `src/lib/mcp/service.ts` — Owner-filtered simulation operations
- [x] `src/lib/mcp/flowSchema.ts` — Zod schemas matching `Scene` type; input/output validation for each tool
- [x] `src/lib/mcp/validation.ts` — Wrapper around `validateScene` + `SimulationCompiler.validateScene`
- [x] `src/lib/mcp/layout.ts` — Wrapper around `computeHorizontalTreeLayout`
- [x] `src/lib/mcp/compiler.ts` — Wrapper around `SimulationCompiler.compileScene` + `compileSceneAsync` (mock-only)

### Phase 3: MCP API Endpoint ✅
- [x] `api/mcp.ts` — Vercel Node.js function using the MCP SDK Streamable HTTP transport.
- [x] Verify opaque bearer tokens against hashed, revocable Supabase records.
- [x] Register flow tools through MCP `tools/list` and `tools/call`.
- [x] Restrict reads and mutations to the authenticated token owner.

### Phase 4: Account Settings UI ✅
- [x] Dashboard MCP access section creates and revokes tokens
- [x] Display token once and list token usage metadata

**Status**: Dashboard token creation and revocation are implemented.

### Phase 5: Website UI Integration
- [ ] "Generate with AI" modal already exists (`AiGenerateModal.tsx`)
- [ ] Add option to connect MCP client instead of pasting JSON
- [ ] When MCP-connected, show "Live sync" indicator
- [ ] Draft/revision workflow: AI proposes changes → user reviews → apply or reject

**Status**: Website-side live MCP generation and revision UI remain future work.

### Phase 6: Tests ✅
- [x] `npm test` — 47 tests pass
- [x] `npm run lint` — TypeScript type checks pass
- [x] `npm run build` — Vercel production build succeeds

### Phase 7: Documentation ✅
- [x] Add MCP section to `README.md` (ongoing)
- [x] Update `.env.example` with server-only MCP requirements ✅
- [x] Create `MCP-INTEGRATION-PLAN.md` ✅
- [x] Add API reference notes

---

## 6. MCP Transport Details (Streamable HTTP)

The endpoint uses `@modelcontextprotocol/sdk`'s `StreamableHTTPServerTransport` in **stateless mode** (no session IDs).

**Protocol**: Standard Streamable HTTP MCP. Clients send JSON-RPC messages for initialization, tool discovery, and tool calls.
**Authorization**: `Bearer <Janut MCP access token>` from Dashboard → MCP access.

Simulation tools use the server-only Supabase service role and always apply an owner filter. `run_flow` is a dry run and never sends HTTP requests.

---

## 7. Security Considerations

- **Never trust AI-supplied `ownerId`**: Always verify PAT ownership server-side
- **Token format**: cryptographically random opaque token; only its SHA-256 hash is stored
- **Scope enforcement**: The token record resolves to one Clerk user ID; every database operation filters by that owner
- **Revocation**: Revoked tokens are rejected immediately
- **HTTPS only**: MCP endpoint must be reachable over HTTPS (Vercel handles this)
- **No secret in scene**: HTTP nodes use `credentialRef`, never embed keys in JSON
- **Mock-only**: MCP `run_flow` never sends outbound HTTP requests

---

## 8. Draft/Revision Flow (Intended Behavior)

When an AI client calls `create_flow` or `update_flow`:

1. AI proposes a new scene or edits
2. System returns the proposed scene + a `revision` identifier
3. User reviews in the UI — the scene does NOT overwrite the existing canvas automatically
4. User can "Apply" or "Reject" the AI proposal
5. If applied, `update_flow` is called with the revised scene and the existing `revision` ID to prevent conflicts

This ensures AI assists, but the human remains in control of the canvas.

---

## 9. Migration Checklist

- [x] Dependencies installed ✅ (already done)
- [x] `.env.example` documents MCP server credentials
- [x] MCP token table migration added
- [x] `src/lib/mcp/` shared modules created ✅
- [x] `api/mcp.ts` endpoint implemented ✅
- [x] Tests written and passing ✅
- [x] Dashboard token management UI implemented
- [x] Apply Supabase migration to production; required Vercel environment variables are configured
- [ ] Website UI updates (AI modal, connected apps section)
- [ ] Full documentation update

---

## 10. What Success Looks Like

- AI client can connect to `https://janut.vercel.app/api/mcp`
- User generates a random MCP token from the dashboard
- AI can validate, create, get, list, update, layout, dry-run, share, and delete flows
- AI-created scenes appear in the user's dashboard, openable in the simulator
- User can revoke a token at any time
- All existing UI/features remain unchanged
- `npm test` passes 45+ tests ✅
- `npm run lint` (`tsc --noEmit`) — build succeeds ✅
- `npm run build` completes successfully ✅
