# Contributing

Thank you for improving OpenAEC MCP. Start with an issue describing the user need, host application/version, public API evidence, safety classification, unit/CRS behavior, and tests. Do not submit proprietary drawings, vendor SDK binaries, secrets, or code copied from incompatible sources.

## Development

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Run `npm run verify` before opening a pull request.
4. Add or update catalog metadata and generated tool documentation for every tool.
5. Include unit, contract, permission, rollback, idempotency, and error tests appropriate to the change.

New adapters must follow [docs/development/new-adapter.md](docs/development/new-adapter.md). An unavailable or unverified API must remain unsupported; never return fabricated success or silently use UI automation.

Commits should be focused and use clear imperative subjects. Pull requests must explain behavior, risk, verification, compatibility, and documentation changes. By contributing, you agree that your contribution is licensed under Apache-2.0 and that you have the right to submit it.

