# AI simulation format

You can ask an AI to write a simulation as JSON. Paste the JSON into the simulator with the **Scene JSON** modal.

## Rules for the AI

1. Return only JSON. Do not add markdown, comments, or text before or after it.
2. Use the exact field names below.
3. Every node needs a unique `id`, a `type`, a `title`, and a `position`.
4. Every edge needs a unique `id`, `sourceNodeId`, `sourcePort`, `targetNodeId`, and `targetPort`.
5. Edge endpoints must point to existing node ids.
6. Use only the node types and ports listed below.

## Scene fields

- `id` (string)
- `title` (string)
- `subtitle` (string)
- `description` (string)
- `category` (string)
- `flowchartType` (string): `process`, `swimlane`, `dfd`, or `system`
- `nodes` (array)
- `edges` (array)
- `invariants` (array, optional): `{ id, description, evaluate }`
- `stateBoundaries` (object, optional): `{ preConditions, postConditions }`

## Node types

- `start_end`: needs `subType` = `start` or `end`
- `process`: action step
- `decision`: needs `ruleType`; use ports `out_true` and `out_false`
- `input_output`: needs `ioType` (`input` or `output`) and `resourceType`
- `data_store`: needs `storageType` and `state`
- `fork_join`: needs `subType` (`fork` or `join`) and `threadsCount`
- `loop`: needs `loopVariable`, `maxIterations`, and `loopCondition`
- `actor`: needs `role` and `avatarColor`
- `action`, `condition`, `entity`: older names for `process`, `decision`, `data_store`

Every node also needs `position`: `{ "x": number, "y": number }`.

## Ports

- Default nodes: `in`, `out`
- `decision`: `in`, `out_true`, `out_false`
- `fork_join` fork: `in`, `out_a`, `out_b`
- `loop`: `in`, `loop_continue`, `loop_exit`

## Example

```json
{
  "id": "ai-example",
  "title": "AI Example",
  "subtitle": "Generated flow",
  "description": "A small example flow.",
  "category": "Custom",
  "flowchartType": "process",
  "nodes": [
    {
      "id": "start",
      "type": "start_end",
      "subType": "start",
      "title": "Start",
      "position": { "x": 40, "y": 120 }
    },
    {
      "id": "task",
      "type": "process",
      "title": "Do work",
      "position": { "x": 260, "y": 120 }
    },
    {
      "id": "end",
      "type": "start_end",
      "subType": "end",
      "title": "End",
      "position": { "x": 480, "y": 120 }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "sourceNodeId": "start",
      "sourcePort": "out",
      "targetNodeId": "task",
      "targetPort": "in"
    },
    {
      "id": "e2",
      "sourceNodeId": "task",
      "sourcePort": "out",
      "targetNodeId": "end",
      "targetPort": "in"
    }
  ]
}
```

## Prompt you can give an AI

Use this text:

> Write a Janut Simulator scene as JSON only. Follow the schema in AI_SIMULATION_FORMAT.md. Return only valid JSON. Do not wrap it in markdown. Make a small flow with a start node, one or two process nodes, and an end node. Use unique ids. Put nodes left to right with x positions 40, 260, 480, and y 120.
