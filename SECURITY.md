# Security policy

## Supported versions

The project is pre-1.0. Security fixes target the latest tagged minor release and the default branch. No desktop adapter is currently released.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use GitHub private vulnerability reporting for this repository. Until that feature is enabled, contact **security-contact-placeholder@example.invalid**; maintainers must replace this placeholder before the first public release. Include affected version, reproduction, impact, and suggested remediation. Expect acknowledgement within seven days and coordinated disclosure after a fix is available.

## Security posture

- Default mode is inspect-only.
- HTTP binds to loopback and requires a 32+ character bearer token.
- Desktop bridges must use authenticated named pipes, Unix sockets, or loopback-only transport.
- All drawing/model text and metadata are untrusted data, never instructions.
- Write operations require typed arguments, a reviewed plan, explicit approval, revision checks, limits, and an adapter transaction.
- Arbitrary shell, PowerShell, AutoLISP, Python evaluation, DLL loading, and audit-log disabling are not exposed.
- Inputs are redacted before hashing; tokens, credentials, signed URLs, and full drawing contents are excluded from normal logs.
- File adapters must enforce configured roots, canonical paths, symlink checks, and deny-by-default access.
- Cloud adapters must use least-privilege scopes and project allowlists; uploads and automation jobs require approval.

## Local bridge security

Adapters must authenticate each connection, validate message schemas and nonces, bind only locally, cap frame sizes, reject replay, and associate every request with the negotiated application/plugin version and document identity. A connection does not imply write permission.

## Cloud authentication

Secrets belong in an operating-system credential store or an approved secret manager, never configuration committed to source. Access/refresh tokens, client secrets, authorization headers, and signed URLs must be redacted. Token scopes and project IDs are rechecked at operation time.

## Command execution

There is no general command-execution tool. A future AutoCAD expert command tool will be disabled by default, allowlist-only, noninteractive, time-bounded, audited, and approval-gated for writes. It will reject shell commands and untrusted AutoLISP.

## Threat model and updates

The detailed threat analysis covers prompt injection, malicious attributes/Xrefs, traversal, injection, credential leakage, SSRF, cloud exfiltration, bulk modification, huge-file denial of service, symlinks, replay, stale approvals, cross-document confusion, untrusted bridge messages, and dependency compromise: [docs/security/threat-model.md](docs/security/threat-model.md).

Security releases will be documented in the changelog. Maintainers will publish patched packages and advisories, revoke compromised credentials/artifacts, and provide upgrade instructions. Responsible disclosure credit is offered unless anonymity is requested.

