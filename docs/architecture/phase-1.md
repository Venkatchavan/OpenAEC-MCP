# Phase 1 architecture and implementation baseline

## 1. Concise architecture proposal

OpenAEC MCP is a hexagonal monorepo. The MCP server owns protocol transports, resources, prompts, and tool registration. Shared TypeScript packages own schemas, units, geometry, safety, validation, auditing, and catalog metadata. A language-neutral JSON contract separates those packages from host adapters. Every adapter negotiates granular capabilities at runtime; unavailable capabilities remove dependent tools from discovery.

Writes follow a durable architectural boundary even though Phase 1 storage is in memory: validate typed input → create an expiring dry-run change plan → record explicit plan-scoped approval → recheck revision/policy/limits/idempotency → serialize by document → execute one adapter transaction → audit the result. Host content is always treated as untrusted data.

## 2. Final monorepo directory tree

```text
open-aec-mcp/
├── apps/
│   ├── mcp-server/
│   ├── desktop-bridge-manager/
│   └── configuration-ui/
├── adapters/
│   ├── autocad-plugin/
│   ├── civil3d-plugin/
│   ├── revit-plugin/
│   ├── qgis-plugin/
│   ├── freecad-plugin/
│   └── aps-cloud/
├── packages/
│   ├── contracts/
│   ├── tool-catalog/
│   ├── units/
│   ├── geometry/
│   ├── coordinate-systems/
│   ├── safety-engine/
│   ├── audit-logger/
│   ├── validation/
│   ├── shared-types/
│   └── test-fixtures/
├── docs/
│   ├── adapters/
│   ├── architecture/
│   ├── development/
│   ├── reference/
│   └── security/
├── examples/
├── schemas/
├── scripts/
├── installers/
├── .github/workflows/
├── server.json
├── package.json
├── README.md
├── LICENSE
├── SECURITY.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── CHANGELOG.md
└── THIRD_PARTY_NOTICES.md
```

Directories for later phases contain only status/API-boundary documentation, not fake implementations.

## 3. Component interaction diagram

```mermaid
sequenceDiagram
  participant C as MCP client
  participant S as MCP server
  participant P as Safety engine
  participant A as Adapter
  participant L as Audit logger

  C->>S: list tools/resources/prompts
  S->>A: negotiate capabilities
  A-->>S: verified flags and versions
  S-->>C: capability-gated surface
  C->>S: create_line_plan(explicit units, revision, idempotency)
  S->>P: validate and build plan
  P-->>C: plan, warnings, approval and rollback requirements
  C->>S: approve_change_plan(planId, identity)
  S->>P: issue expiring plan-scoped token
  P-->>C: approval token
  C->>S: execute_change_plan(planId, token)
  S->>P: recheck policy, expiry, revision, limits and lock
  P->>A: execute one atomic operation
  A-->>P: result or rolled-back failure
  P->>L: redacted audit event
  P-->>C: structured result or stable error
```

## 4. Tool taxonomy

| Namespace | Responsibility | Phase 1 examples |
|---|---|---|
| `aec.system.*` | Adapter health and capability discovery | `list_applications`, `list_capabilities` |
| `aec.document.*` | Bounded document inspection/lifecycle | `list`, `get_active`, `get_metadata` |
| `aec.selection.*` | Host selection operations | Phase 2+ |
| `aec.geometry.*` | Typed geometry calculations and operations | `create_line_plan` |
| `aec.layer.*`, `aec.block.*`, `aec.annotation.*` | CAD organization/content | Phase 2 |
| `aec.civil.*` | Civil 3D domain workflows | Phase 3 |
| `aec.gis.*` | GIS operations | Phase 4 |
| `aec.bim.*` | Revit/IFC BIM operations | Phase 4 |
| `aec.validation.*` | Versioned advisory rules | `run` |
| `aec.export.*` | Controlled export | Later phases |
| `aec.automation.*` | Bounded batch orchestration | Later phases |
| `aec.transaction.*` | Plan, approval, execution, status, rollback | `approve_change_plan`, `execute_change_plan` |

Each catalog record states purpose, exact operation, prerequisites, safety class, units, CRS expectations, adapters, versions, side effects, approval, capabilities, and an example. Zod supplies strict runtime input/output schemas.

## 5. Risk register

| Risk | Likelihood / impact | Phase 1 control | Residual work |
|---|---|---|---|
| Model text prompt injection | High / high | Treat content as untrusted; prompt/server instructions; no command execution | Content-origin labels and adversarial fixtures |
| Wrong document or stale approval | Medium / critical | Stable document ID, expected revision, expiring plan-scoped approval | Persisted revision mapping per host |
| Unit or CRS ambiguity | High / critical | Explicit unit schemas; CRS/document-local warning; no silent unit default for writes | Host unit/CRS conformance suites |
| Excessive modification | Medium / high | Inspect default, object limits, plan counts, per-document write lock | Persistent quotas and operator UI |
| Transaction failure | Medium / high | One operation boundary; fake snapshot rollback; rollback tests | Verify native rollback per host/version |
| Capability fabrication | Medium / high | Runtime flags gate discovery; unsupported false flags | Official API verification matrices |
| Secret leakage | Medium / critical | Recursive redaction; input hashes; HTTP token never returned | Secret manager integration and DLP tests |
| Public bridge exposure | Medium / critical | Loopback default; bearer token required for HTTP | TLS gateway and enterprise auth profile |
| Replay/idempotency error | Medium / high | Idempotency map, token expiry and one-use cleanup | Durable operation store and nonce persistence |
| Denial of service | Medium / high | Query/write limits and operation timeout | Large-drawing benchmarks and backpressure |
| Dependency compromise | Medium / high | Lockfile, audit, Dependabot/CodeQL workflows | Signed releases, SBOM and provenance in Phase 6 |
| Vendor/API version drift | High / medium | Adapter-version capability negotiation | Tested compatibility runner matrix |

## 6. Compatibility strategy

Adapters identify application version, plugin version, and individual capabilities such as `surface.read` or `geometry.create.line`. A server registers a tool only when every required capability is true. Each host adapter will maintain a version matrix derived from official public documentation and compilation/runtime verification. Unsupported or uncertain APIs return `CAPABILITY_NOT_SUPPORTED`; UI automation and command fallbacks are never silent.

The stable boundary is language-neutral JSON validated from Zod/JSON Schema. C# adapters use .NET 8 where the host supports it, Python is limited to native QGIS/FreeCAD integration, and host-specific threads/transactions remain inside adapters. See `docs/adapters/compatibility.md`.

## 7. First-release scope

The Phase 1 release is a developer preview, not the first stable multi-host release. It includes:

- npm/npx-capable MCP server with stdio and authenticated loopback Streamable HTTP;
- verified MCP tools, resources, prompts, structured outputs, and protocol test;
- shared error/unit/geometry/CRS/adapter contracts;
- capability filtering, safety modes, expiring approvals, revision checks, idempotency, locks, and limits;
- redacted JSON audit events and OpenTelemetry API spans;
- configurable advisory validation engine;
- synthetic adapter supporting one complete read/plan/write/rollback workflow;
- strict TypeScript build, tests, coverage policy, CI, documentation, and registry metadata.

It intentionally excludes claims of desktop/cloud adapter support, installers, persistence, vendor app-store submissions, and signed production releases.

## 8. Milestone plan

1. Core vertical slice: implemented in Phase 1.
2. AutoCAD: verified public APIs, desktop bridge authentication, read/geometry/layer/block/annotation workflows, native transactions, ZIP installer.
3. Civil 3D: COGO/surface/alignment/profile vertical slices before corridor/network breadth; capability matrix per version.
4. QGIS, Revit, FreeCAD: native threading/transaction patterns and one complete workflow each.
5. APS: least-privilege OAuth, project allowlists, derivative/data/automation workflows, hardened remote deployment.
6. Release hardening: installers, performance/large-file suites, conformance, SBOM, signing, provenance, checksums, registry/package publication.

Every milestone begins with official API citations, explicit unsupported cases, a smallest complete workflow, tests, and an honest failure report.

## 9. Exact Phase 1 file manifest

Created implementation/configuration files:

```text
.env.example
.gitignore
.npmrc
eslint.config.js
package.json
package-lock.json
server.json
tsconfig.base.json
tsconfig.json
vitest.config.ts
schemas/config.schema.json
scripts/clean.mjs
scripts/bundle-server.mjs
scripts/generate-tool-docs.mjs
scripts/prepare-package.mjs
apps/mcp-server/package.json
apps/mcp-server/tsconfig.json
apps/mcp-server/src/cli.ts
apps/mcp-server/src/config.ts
apps/mcp-server/src/doctor.ts
apps/mcp-server/src/index.ts
apps/mcp-server/src/runtime.ts
apps/mcp-server/src/server.ts
apps/mcp-server/src/transports.ts
packages/shared-types/{package.json,tsconfig.json,src/index.ts}
packages/contracts/{package.json,tsconfig.json,src/index.ts}
packages/units/{package.json,tsconfig.json,src/index.ts}
packages/geometry/{package.json,tsconfig.json,src/index.ts}
packages/coordinate-systems/{package.json,tsconfig.json,src/index.ts}
packages/safety-engine/{package.json,tsconfig.json,src/index.ts}
packages/audit-logger/{package.json,tsconfig.json,src/index.ts}
packages/validation/{package.json,tsconfig.json,src/index.ts}
packages/tool-catalog/{package.json,tsconfig.json,src/index.ts}
packages/test-fixtures/{package.json,tsconfig.json,src/index.ts}
```

Tests live alongside their corresponding source as `index.test.ts`, plus `apps/mcp-server/src/config.test.ts` and `server.test.ts`. Documentation/governance files, workflow files, examples, and later-phase boundary READMEs are also part of the Phase 1 repository baseline.

## Official API position at Phase 1 start

- MCP: stable `@modelcontextprotocol/sdk` 1.29.0; stdio, Streamable HTTP, tools, resources, prompts, and in-memory protocol testing use its documented APIs.
- Autodesk AutoCAD/Civil 3D/Revit: no host implementation or capability claim in Phase 1; public API verification is required at the start of their phase.
- QGIS/FreeCAD: no host implementation or capability claim in Phase 1; native Python APIs must be verified at Phase 4 start.
- APS: no cloud implementation or capability claim in Phase 1; current official scopes/endpoints must be verified at Phase 5 start.
