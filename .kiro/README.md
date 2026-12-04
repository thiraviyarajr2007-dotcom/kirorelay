# .kiro Directory

This directory is prepared for the **Kiro Engineering Phase** of KiroRelay.

In this initial foundation phase, Kiro IDE was not used to generate specs, steering files, or hooks; therefore, no fabricated Kiro artifacts are included here.

During the Kiro engineering phase, this directory will host:
- `.kiro/specs/` — formal feature specifications and property-based tests for the Production Recovery Engine, GitHub/Vercel provider adapters, and MCP server.
- `.kiro/steering/` — architectural, security, and design-system steering rules for Kiro agents.
- `.kiro/hooks/` — event-driven Kiro agent hooks (e.g., on-commit check, on-deployment-failure evidence collection).
- `.kiro/settings/mcp.json` — workspace-scoped MCP server configuration for KiroRelay's custom MCP server.

See `docs/KIRO-HANDOFF.md` for the complete engineering handoff specification.
