# AI simulation format

You can ask any AI model to write a Janut Simulator scene as JSON, then paste it into the **Generate a simulation with AI** modal (or the **Scene JSON** modal) inside the simulator.

## Rules for the AI

1. Return only a single raw JSON object. No markdown fences, comments, or extra text.
2. Use the exact field names, node types, port names, and enum values below.
3. Never use legacy node aliases (`action`, `condition`, `entity`).
4. Every node needs a unique `id`, a valid `type`, a `title`, and numeric `position` (`{ "x": number, "y": number }`).
5. Every edge needs a unique `id`, `sourceNodeId`, `sourcePort`, `targetNodeId`, and `targetPort` pointing to existing nodes.
6. Put spaces around subtraction (`a - b`) because node IDs may contain hyphens.

## Scene fields

- `id`, `title`, `subtitle`, `description`, `category` (required strings)
- `flowchartType` (required): `process` | `swimlane` | `dfd` | `system`
- `variables` (optional): `{ id, name, type ("number"|"string"|"boolean"|"object"), initialValue, expression?, description? }[]` — use `"object"` for JSON values; read them with a field path such as `payload.tier`
- `swimlanes` (optional): `{ id, name, role, color, y, height }[]`
- `stateBoundaries` (optional): `{ preConditions: string[], postConditions: string[] }`
- `invariants` (optional): `{ id, description, evaluate }[]`
- `nodes` (required): `FlowNode[]`
- `edges` (required): `FlowEdge[]`

## Node types

- `start_end`: `subType` (`start` | `end`), optional `stateConstraint`
- `actor`: `role`, `avatarColor`
- `input_output`: `ioType` (`input` | `output`), `resourceType` (`user_entry` | `api_payload` | `document` | `receipt` | `sensor_data`), optional `declaredVariables` (on inputs), `outputTemplate` (on outputs) — do not use `valueAmount`, `unit`, or `valueExpression`
- `process`: `assignments` (`{ target, expression }[]`, executed sequentially top-to-bottom so later operations can reference earlier ones) — avoid legacy `valueAmount`/`currency`
- `decision`: `ruleType` (`binary_branch` | `threshold` | `percentage_split` | `multi_way`) plus mode fields (`conditions`: `{ id, left, operator, right, combinator?: "AND"|"OR", openParens?: number, closeParens?: number }[]` for grouped multi-condition rules, `conditionExpression`, `thresholdVariable`/`thresholdOperator`/`thresholdValue`/`thresholdValueExpression`, `splitPercentageA`/`splitPercentageB`/`splitPercentageAExpression`, or edge `condition` + `isDefault`)
- `loop`: `loopVariable`, `maxIterations`, `loopCondition` (**exit condition** — loop stops when `true`; `iteration` starts at 1, so for N passes use `iteration > N` or a counter like `ledger.recordsCount >= N`), optional `maxIterationsExpression`
- `fork_join`: `subType` (`fork` | `join`), `threadsCount`
- `data_store`: `storageType` (`relational_db` | `document_store` | `in_memory` | `escrow` | `campaign` | `bank_account` | `platform_treasury`), `state` (object with domain-appropriate fields or `{}` — do not force `balance`/`goal`/`currency` for non-monetary flows; use explicit `assignments` to update custom fields)
- `http_request`: `request` object — `method` (`GET` | `POST` | `PUT` | `PATCH` | `DELETE`), `url` (full http/https URL; `{{var}}` allowed), `timeoutMs` (1000–60000), `responseFormat` (`auto` | `json` | `text`), `responseVariable` (identifier, e.g. `response`), optional `headers`/`queryParams` (`{ key, value }[]`), `bodyMode` (`none` | `json` | `text` | `form`) with `body`, `auth` (`{ mode: none|bearer|basic|api_key, credentialRef?, username?, headerName? }`), `mock` (`{ enabled, status, body }`), `failOnHttpError`. Never put secrets in the scene; use `auth.credentialRef` and a credential stored in the app. Later nodes read `<responseVariable>.status`, `.ok`, `.body.<field>`.

All nodes support optional `description`, `swimlaneId`, `unit`, and `assignments` (`{ target, expression }[]`).

## Ports

Allowed strings: `in`, `out`, `out_a`, `out_b`, `out_true`, `out_false`, `loop_continue`, `loop_exit`.

- Default nodes: `in`, `out`
- `decision` (`binary_branch` / `threshold`): `in`, `out_true`, `out_false`
- `decision` (`percentage_split`) and `fork_join` (`fork`): `in`, `out_a`, `out_b`
- `loop`: `in`, `loop_continue`, `loop_exit` (loop body returns to `in` with `isLoopBack: true`)

## Expressions & templates

- Operators: `+ - * / % == != < <= > >= && || !` (always add spaces around `-`)
- Functions: `min`, `max`, `abs`, `round`, `floor`, `ceil`, `pow`
- Names: declared variable names, `<storeId>.<field>`, `token.amount` / `amount`, `iteration`
- Reserved names: `true`, `false`, `iteration`, `amount`, `token`, `state`, `vars`, `min`, `max`, `abs`, `round`, `floor`, `ceil`, `pow`
- Output templates (`outputTemplate`): `"Total: ${{total}}"`

## Prompt source

The full copyable prompt with two verified, runnable JSON examples lives in `src/data/aiSimulationPrompt.ts` and is surfaced directly inside the **Generate a simulation with AI** modal.
