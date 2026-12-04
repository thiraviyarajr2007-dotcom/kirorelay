# KiroRelay Architecture

- `packages/contracts`: Shared domain types, provider adapter interfaces, and strict `zod` IPC schemas.
- `packages/core`: Pure business logic — `incidentStateMachine`, `correlateIncidents`, `deriveEvidenceProjectStatus`, `redactSensitiveText`, `buildRecoveryContextExport`.
- `packages/demo-data`: Deterministic `acme-cloud/billing-edge` fixture and shared `applyDemoIncidentTransition`.
- `packages/provider-adapters`: `LocalGitAdapter`, `LiveGitHubAdapter`, `LiveVercelAdapter`, and demo adapters.
- `packages/mcp-server`: Official `@modelcontextprotocol/sdk` `stdio` server exposing 8 read-only tools backed by the extension's redacted state snapshot.
- `packages/ui`: Arctic Blue / Midnight Blue design tokens and accessible React components.
- `apps/webview`: Shared React frontend (`VsCodeHostTransport` singleton in IDE, `BrowserMockTransport` in browser).
- `apps/extension`: Extension host, `SecretStorage`, polling timer, Command Palette, Status Bar, and CSP webview host.
- `powers/kirorelay`: Installable Kiro Power manifest, MCP config, and recovery skill.
