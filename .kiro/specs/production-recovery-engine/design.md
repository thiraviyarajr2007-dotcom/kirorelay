# Design: KiroRelay Production Recovery Engine

- **Contracts (`@kirorelay/contracts`):** `zod` schemas (`WebviewToHostMessageSchema`, `PreferencePatchSchema`) validate all webview-to-host IPC.
- **Core (`@kirorelay/core`):**
  - `deriveEvidenceProjectStatus` distinguishes `healthy`, `verifying`, `attention_required`, `degraded`, `partially_available`, `stale`, `disconnected`, and `unknown`.
  - `correlateIncidents` correlates failed deployments by exact SHA, deduplicates by `failedDeploymentId`, and redacts secrets.
  - `transitionIncidentState` enforces diff-hash approval, test pass gate, and multi-field recovery verification.
- **Adapters (`@kirorelay/provider-adapters`):** `LocalGitAdapter`, `LiveGitHubAdapter`, and `LiveVercelAdapter` with timeouts, retries, and error redaction.
- **MCP Server (`@kirorelay/mcp-server`):** `McpServer` + `StdioServerTransport` reading the redacted snapshot from `KIRORELAY_STATE_FILE` (or explicit demo fallback).
