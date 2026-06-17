# Testing

Run the complete local gate:

```sh
npm run verify
npm run test:coverage
```

The official SDK in-memory transport verifies MCP initialization, tool/resource/prompt discovery, structured tool output, and shutdown without a licensed CAD application. The synthetic adapter tests explicit approval, stale revisions, idempotency, transaction rollback, and stable errors.

To inspect manually after building:

```sh
npx @modelcontextprotocol/inspector node apps/mcp-server/dist/cli.js
```

Confirm that nine Phase 1 tools, the resource catalog, and 14 prompts are visible. In default inspect mode, creating a plan succeeds while approval is denied. Set `OPENAEC_MODE=assisted` only in a disposable synthetic test session to exercise execution.

Host adapter suites must be optional and separately labelled because licensed applications/runners may be unavailable. Synthetic fixtures must be legally distributable and contain no customer or vendor sample drawings without explicit redistribution permission.

