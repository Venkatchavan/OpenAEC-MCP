# Configuration

Configuration is JSON validated by `schemas/config.schema.json`; environment variables override transport settings.

```json
{
  "transport": "stdio",
  "host": "127.0.0.1",
  "port": 3000,
  "mode": "inspect",
  "allowRemoteBind": false,
  "limits": {
    "maxObjectsPerWrite": 100,
    "maxObjectsPerDelete": 0,
    "maxQueryResults": 500,
    "maxOperationDurationMs": 30000
  }
}
```

Set `OPENAEC_CONFIG` to the file path. Supported overrides are `OPENAEC_TRANSPORT`, `OPENAEC_HOST`, `OPENAEC_PORT`, `OPENAEC_MODE`, and `OPENAEC_HTTP_TOKEN`. Secrets must come from an OS credential store or environment injection and must not be committed.

Modes:

- `inspect`: reads, calculations, validation, and plans only; default.
- `assisted`: reversible writes require an explicit operator approval.
- `automation`: policy may permit configured operations, but destructive/external actions still require their mandated approvals.

Non-loopback binding is rejected unless `allowRemoteBind` is explicitly true. That switch alone does not make remote deployment safe; add TLS, trusted identity, authorization, rate limiting, and network controls.

