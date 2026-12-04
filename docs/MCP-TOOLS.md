# KiroRelay MCP Tools Reference

All tools are served over `stdio` by `@kirorelay/mcp-server` (`packages/mcp-server/dist/cli.js`), configured in `.kiro/settings/mcp.json` and `powers/kirorelay/mcp.json`.

| Tool Name | Access | Description |
|---|---|---|
| `kirorelay_get_project_health` | Read-only | Returns evidence-based health status, provenance (`demo` / `live`), repo, and branch. |
| `kirorelay_list_incidents` | Read-only | Lists tracked incidents with state, severity, deployment ID, and commit SHA. |
| `kirorelay_get_active_incident` | Read-only | Returns the active incident, suspected-cause hypothesis, and `<untrusted_data>` diffs. |
| `kirorelay_get_deployment_status` | Read-only | Returns Vercel deployment status, commit SHA, environment, and URL. |
| `kirorelay_get_build_logs` | Read-only | Returns redacted build logs wrapped in `<untrusted_data>` tags. |
| `kirorelay_correlate_deployment_commit` | Read-only | Correlates a deployment ID to exact commit SHA, changed files, and CI runs. |
| `kirorelay_get_recovery_context` | Read-only | Exports full redacted `RecoveryContextExport` JSON. |
| `kirorelay_verify_deployment_recovery` | Read-only | Verifies whether a subsequent deployment matching project, environment, and SHA is `ready`. |
