# Threat model

## Assets and trust boundaries

Protected assets include engineering documents, model geometry, project metadata, credentials, cloud data, host application integrity, approvals, audit records, and the operator's filesystem. Trust boundaries exist at the MCP client/server transport, server/adapter bridge, adapter/host API, filesystem, cloud API, and dependency/build pipeline.

MCP clients, prompts, drawing text, block attributes, Xrefs, linked models, filenames, GIS attributes, BIM parameters, HTTP responses, and adapter messages are untrusted. Operator approval is trusted only for the exact plan, document revision, identity, policy, and expiry recorded.

## Threats and controls

| Threat | Control |
|---|---|
| Prompt injection in drawing text or malicious block attributes | Treat returned content as quoted data; never route it to control flow; typed tools only; prompts restate the boundary. |
| Malicious external references or linked files | Do not follow automatically; canonicalize and enforce roots; require approval for bind/package/sync; scan metadata within limits. |
| Path traversal and arbitrary file access | Resolve canonical paths, reject out-of-root and denied paths, check symlinks at use time, avoid user-controlled concatenation. |
| Tool-argument, shell, AutoLISP, or Python injection | Zod schemas, enumerations, parameterized APIs, no shell/eval tools, disabled and allowlisted expert command escape hatch only in a later phase. |
| Credential/token/signed-URL leakage | Secret manager, recursive redaction, hash sanitized inputs, normal errors omit technical detail, never return credentials. |
| SSRF | Cloud adapters allowlist schemes/hosts/projects, disable redirects to private ranges, and never accept arbitrary callback URLs. |
| Unapproved cloud upload or confidential export | External-side-effect classification, explicit plan/approval, project and directory allowlists, audit destination and byte count. |
| Excessive object modification | Inspect default, estimated counts, configurable caps, plan preview, document lock, timeouts, and transactional rollback. |
| Denial of service from huge drawings/results | Pagination, maximum results/frame/file/duration, bounded summaries, cancellation, streaming where safe, performance fixtures. |
| Symlink race | Resolve real path and verify immediately before open; platform-specific no-follow handles where available. |
| Untrusted/replayed bridge messages | Mutual/local authentication, nonce/timestamp, schema/version validation, bounded frames, connection-specific capability negotiation. |
| Cross-document confusion | Stable document ID, active document not assumed for writes, expected ID and revision required, lock scoped by document. |
| Stale or replayed approval | Plan-scoped random token stored only as a hash, short expiry, document revision recheck, one-use deletion, idempotency key. |
| Dependency/build compromise | Lockfile, dependency review, CodeQL, Dependabot, secret scanning, minimal packages; SBOM/provenance/signing in release phase. |
| Audit tampering | MCP cannot disable audit; restrictive file permissions; later append-only remote sink/signing for regulated deployments. |

## Residual risks

Phase 1 approvals and idempotency are process-local and disappear at restart. The fake adapter proves orchestration but cannot prove vendor-host transaction behavior. HTTP bearer authentication is appropriate for loopback development; remote use requires TLS, enterprise authentication/authorization, rate limiting, and deployment hardening. Example validation rules are advisory and do not establish code compliance.

## Security test gates

Required gates include unauthenticated HTTP rejection, non-loopback bind rejection, redaction, invalid approval, approval expiry, stale revision, idempotent replay, injected rollback, result limits, traversal/symlink tests when file access arrives, and malicious-content fixtures for every host adapter.

