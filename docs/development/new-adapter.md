# New adapter development

1. Identify official public APIs and supported application versions. Record links and uncertain/missing capabilities.
2. Implement the language-neutral contract in `packages/contracts`; do not import MCP server internals.
3. Authenticate the local bridge and bind only to a named pipe, Unix socket, or loopback transport.
4. Return granular capability flags from runtime/API probes.
5. Use stable document/object identifiers and never retain invalid host pointers beyond a transaction.
6. Dispatch on the host main thread where required, lock the intended document, and wrap one tool operation in one native transaction.
7. Implement bounded reads first, then a smallest plan/approve/write/rollback vertical slice.
8. Add contract, permission, revision, idempotency, rollback, Unicode, unit, CRS, large-file, and malicious-content tests.
9. Add catalog metadata and generated reference documentation. Unsupported APIs remain false and unadvertised.
10. Document installation, compatibility, uninstall, diagnostics, and limitations.

Adapters must not execute arbitrary shell/PowerShell/Python/AutoLISP, load arbitrary libraries, expose credentials, bypass audit, or send model content externally without approval.

