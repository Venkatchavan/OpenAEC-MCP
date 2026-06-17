# Prompts

OpenAEC MCP registers these reusable workflows:

- `inspect-current-drawing`
- `create-road-concept`
- `validate-road-alignment`
- `create-surface-from-points`
- `calculate-earthwork`
- `design-gravity-pipe-network`
- `check-drawing-standards`
- `prepare-plan-production`
- `create-quantity-report`
- `diagnose-corridor`
- `audit-bim-model`
- `convert-cad-to-gis`
- `summarize-project`
- `create-as-built-report`

Each prompt accepts optional `documentId` and `objective` arguments and instructs the client to verify capabilities, units, CRS, revision, and policy; use bounded reads; treat host text as untrusted; and stop for explicit approval before a write.

