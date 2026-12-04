# Implementation Tasks

## Phase 1 & 2 (Completed Foundation)
- [x] 1. Fix foundation defects (status summary, strict verification, zod IPC validation, comprehensive redaction, singleton transport, portable test paths).
- [x] 2. Implement `LocalGitAdapter`, `LiveGitHubAdapter`, and `LiveVercelAdapter`.
- [x] 3. Implement `correlateIncidents` correlation engine with provenance isolation.
- [x] 4. Implement `@kirorelay/mcp-server` with 8 read-only tools and `powers/kirorelay` Power manifest.
- [x] 5. Wire live adapters, polling, SecretStorage prompts, and Kiro MCP investigation prompt into `apps/extension` and `apps/webview`.
- [x] 6. Add unit, property-based (`fast-check`), MCP integration, and Playwright E2E tests.

## Phase 3 (Release Patch & Verification)
- [x] 7. P0: Repair extension-to-MCP cross-platform state bridge (`registry.json` + atomic writes + full `WorkspaceSnapshotSchema` + no silent demo fallback).
- [x] 8. P0: Fix recovery baseline timestamp (`recoveryBaselineAt`) and full working-tree/commit SHA-256 source-change verification.
- [x] 9. P0: Harden deployment promotion (`aliasAssigned`), bounded health check, and MCP verification guards.
- [x] 10. P1: Wire Vercel team context, workspace/project/account scoped incident keys, single-flight epoch invalidation, and bridge health reporting.
- [x] 11. P1: Bundle `media/mcp/cli.mjs` in VSIX, test bundled CLI over stdio, and prepare `examples/disposable-demo-app/`.
- [ ] 12. Manual: Verify interactive Kiro IDE GUI, Kiro Power activation, and live disposable-app recovery with user GitHub/Vercel tokens.
