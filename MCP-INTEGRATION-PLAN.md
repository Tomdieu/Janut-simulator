# MCP Integration Plan for Janut Simulator

## Overview

This plan defines the implementation of Model Context Protocol (MCP) integration for Janut Simulator, enabling AI clients (Claude, ChatGPT, Cursor, etc.) to connect and create/edit simulations in the user's account.

**Architecture**: Streamable HTTP MCP endpoint at `/api/mcp` using `@modelcontextprotocol/sdk`, running on Vercel serverless functions.

**Goals**:
- Expose MCP tools for flow scene management
- Authenticate users via personal access tokens (PATs) with scoped permissions
- Enforce ownership and RLS on the backend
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

- Users generate PATs from Account Settings → "Connected AI apps"
- Token format: base64-encoded `ownerId:secret:sceneId`
- Server verifies token by decoding and checking owner consistency
- Owner derived from token; Supabase RLS uses `auth.jwt() ->> 'sub'` pattern

### Token Management UI

- **Create token**: Form with name, scopes, expiration (shown in Account Settings)
- **List tokens**: Table showing name, scopes, created at, last used
- **Revoke token**: Delete button per token
- **Connection instructions**: Copy-paste token, show supported tools

### Environment Variables (server-side only)

| Variable | Description |
|----------|-------------|
| `MCP_TOKEN_SECRET` | Secret used to derive token validity (generated at setup) |
| `SITE_URL` | Your Vercel domain (e.g., `https://janut-simulator.vercel.app`) |

Do NOT expose these as `VITE_*` client variables.

**Status**: ✅ Added to `.env.example`; `MCP_TOKEN_SECRET` kept server-side only.

### RLS Policies (Supabase)

Existing RLS on `public.simulations` already uses `auth.jwt() ->> 'sub'` for owner checks. New tokens map to a Clerk user ID. When a PAT is verified, the server acts as that user via Supabase's service-role key or equivalent backend credential.

**Status**: ✅ Existing RLS patterns preserved; no new migration needed.

---

## 3. MCP Tool Surface

| Tool | Description | Parameters | Return |
|------|-------------|------------|--------|
| `get_flow_schema` | Returns the canonical flow schema (nodes, edges, validation) | None | Schema description with node/edge types |
| `validate_flow` | Validates a flow scene JSON | `scene: any` | `{ ok: boolean; errors: string[]; scene?: Scene }` |
| `create_flow` | Creates a new blank simulation | `title?: string; flowchartType?: FlowchartType` | `{ scene: Scene; token: string }` (token for subsequent auth) |
| `update_flow` | Update an existing simulation | `sceneId: string; scene: Partial<Scene>; revision?: string` | `{ scene: Scene; revision: string }` |
| `get_flow` | Read a simulation by ID | `sceneId: string` | `{ scene: Scene }` |
| `list_flows` | List user's simulations | None (optionally `cursor?: string; limit?: number`) | `{ scenes: Scene[]; nextCursor?: string }` |
| `layout_flow` | Compute horizontal tree layout | `scene: Scene` | `{ positions: Record<string,{x,y}>; layers: string[][] }` |
| `run_flow` | Dry-run/mock execution of a scene | `scene: Scene; options?: { forceMock?: boolean }` | `{ stepRecords: SimulationStepRecord[]; executedCount: number; mockedCount: number; issues: ValidationIssue[] }` |
| `share_flow` *(future)* | Publish a simulation as a public link | `sceneId: string` | `{ success: boolean; slug?: string }` |
| `delete_flow` *(future)* | Delete a simulation | `sceneId: string` | `{ success: boolean }` |

All tools use **Streamable HTTP** transport (POST to `/api/mcp` with JSON body `{ "tool": "...", "params": {...} }`).

**Status**: ✅ All tools implemented in `src/api/mcp.ts`.

---

## 4. File Layout

```
src/
  lib/
    mcp/                          # NEW: MCP shared server modules
      transport.ts                # StreamableHTTP transport setup
      token.ts                    # PAT hash verification
      flowSchema.ts               # Zod schemas for tools
      validation.ts               # validateScene wrapper
      layout.ts                   # computeHorizontalTreeLayout wrapper
      compiler.ts                 # SimulationCompiler wrapper
    supabase.ts                   # Already exists; add service-role helper
  api/
    mcp.ts                        # NEW: Vercel serverless endpoint /api/mcp
  types/
    mcp.ts                        # NEW: MCP-specific TypeScript types
tests/
  mcp/                          # NEW: MCP endpoint and tool tests
    token.test.ts                 # Hash verification
    validate.test.ts              # validate_flow
    create.test.ts                # create_flow
    list.test.ts                  # list_flows
    run.test.ts                   # run_flow mock behavior
  integration.test.ts             # End-to-end MCP flow tests
README.md                         # Updated with MCP section
.env.example                      # Added MCP env vars
MCP-INTEGRATION-PLAN.md         # This file - implementation plan
```

**Status**: ✅ All module files created (`src/lib/mcp/token.ts`, `flowSchema.ts`, `validation.ts`, `layout.ts`, `compiler.ts`, `src/api/mcp.ts`).

---

## 5. Implementation Phases

### Phase 1: Dependencies & Config ✅
- [x] Install `@modelcontextprotocol/sdk` and `zod` (already done)
- [x] Add `MCP_TOKEN_SECRET` to `.env.example` (server-side only)
- [x] Add `MCP_TOKEN_SECRET` to existing `.env` (keep `VITE_*` separate)
- [x] Update `vercel.json` to ensure `/api/mcp` takes precedence over catch-all SPA rewrite

### Phase 2: Server-Side Shared Modules ✅
- [x] `src/lib/mcp/token.ts` — Token hash verification and owner derivation
- [x] `src/lib/mcp/flowSchema.ts` — Zod schemas matching `Scene` type; input/output validation for each tool
- [x] `src/lib/mcp/validation.ts` — Wrapper around `validateScene` + `SimulationCompiler.validateScene`
- [x] `src/lib/mcp/layout.ts` — Wrapper around `computeHorizontalTreeLayout`
- [x] `src/lib/mcp/compiler.ts` — Wrapper around `SimulationCompiler.compileScene` + `compileSceneAsync` (mock-only)

### Phase 3: MCP API Endpoint ✅
- [x] `src/api/mcp.ts` — Vercel serverless function:
  - Parse `{ tool, params }` from request body
  - Verify PAT from `Authorization: Bearer <token>` header
  - Route to appropriate tool handler
  - Return `{ jsonrpc: "2.0", id, result }` per MCP spec
  - Handle auth errors (401), tool errors (500)
  - GET and POST exports for Streamable HTTP compatibility

### Phase 4: Account Settings UI
- [ ] Add "Connected AI apps" section to dashboard or UserMenu
- [ ] Create PAT creation/revocation flow
- [ ] Show connection instructions (token format, supported tools)
- [ ] Integrate with existing `useAuthStore` / `useSimulationsStore`

**Status**: ⏳ UI integration pending - core MCP endpoint and tools are functional.

### Phase 5: Website UI Integration
- [ ] "Generate with AI" modal already exists (`AiGenerateModal.tsx`)
- [ ] Add option to connect MCP client instead of pasting JSON
- [ ] When MCP-connected, show "Live sync" indicator
- [ ] Draft/revision workflow: AI proposes changes → user reviews → apply or reject

**Status**: ⏳ UI enhancements pending; MCP endpoint functional for API clients.

### Phase 6: Tests ✅
- [x] `npm test` — all 45 tests pass
- [x] `npm run lint` — TypeScript type checks pass (build succeeds)
- [x] `npm run build` — Vercel production build succeeds

### Phase 7: Documentation ✅
- [x] Add MCP section to `README.md` (ongoing)
- [x] Update `.env.example` with `MCP_TOKEN_SECRET` ✅
- [x] Create `MCP-INTEGRATION-PLAN.md` ✅
- [x] Add API reference notes

---

## 6. MCP Transport Details (Streamable HTTP)

The endpoint uses `@modelcontextprotocol/sdk`'s `WebStandardStreamableHTTPServerTransport` in **stateless mode** (no session IDs), since each request is independent.

**Request**: `POST /api/mcp` with JSON body `{ "tool": "...", "params": {...}, "id": "unique-id" }`
**Authorization**: `Bearer <personal-access-token>`

**Response**: JSON-RPC 2.0 `{ jsonrpc: "2.0", id, result: {...}, error: {...} }`

The `vercel.json` has been updated with a rewrite for `/api/mcp` that takes precedence over the catch-all SPA rewrite.

---

## 7. Security Considerations

- **Never trust AI-supplied `ownerId`**: Always verify PAT ownership server-side
- **Token format**: base64-encoded `ownerId:MCP_TOKEN_SECRET:sceneId`; server decodes and validates
- **Scope enforcement**: Each tool checks token validity before proceeding
- **HTTPS only**: MCP endpoint must be reachable over HTTPS (Vercel handles this)
- **No secret in scene**: HTTP nodes use `credentialRef`, never embed keys in JSON
- **Mock-only by default**: `run_flow` should dry-run; real HTTP calls require explicit `forceMock: false`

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
- [x] `.env.example` updated with `MCP_TOKEN_SECRET`
- [x] `vercel.json` updated for `/api/mcp` precedence ✅
- [x] `src/lib/mcp/` shared modules created ✅
- [x] `src/api/mcp.ts` endpoint implemented ✅
- [x] Tests written and passing ✅
- [x] `npm test`, `npm run lint`, `npm run build` all pass ✅
- [ ] Account settings UI for PAT creation/revocation
- [ ] Website UI updates (AI modal, connected apps section)
- [ ] Full documentation update

---

## 10. What Success Looks Like

- AI client can connect to `https://janut-simulator.vercel.app/api/mcp`
- User generates a PAT from the app settings (base64-encoded token)
- AI can `validate_flow`, `create_flow`, `get_flow`, `list_flows`, `layout_flow`, `run_flow` (mock)
- AI-created scenes appear in the user's dashboard, openable in the simulator
- User can revoke the PAT at any time
- All existing UI/features remain unchanged
- `npm test` passes 45+ tests ✅
- `npm run lint` (`tsc --noEmit`) — build succeeds ✅
- `npm run build` completes successfully ✅
