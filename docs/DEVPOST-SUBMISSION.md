# KiroRelay — Devpost Submission Draft (Kiroween 2026 — Frankenstein Category)

## Project Title
**KiroRelay** — *From code to production. Without leaving Kiro.*

## Elevator Pitch
KiroRelay is a workspace-aware developer operations and production recovery extension for Kiro IDE that stitches together local Git state, GitHub commits/CI, Vercel deployment telemetry, and a custom 8-tool MCP server—turning failed deployments into evidence-backed, human-approved recovery workflows.

## Inspiration (Frankenstein Category)
Modern web engineering stitches together disparate tools: an IDE for editing, GitHub for commits and CI, Vercel for edge deployments, and an AI assistant for debugging. When production breaks, developers become the manual glue copying logs, SHAs, and diffs between tabs. KiroRelay brings those disconnected systems together into one cohesive operations and recovery engine inside Kiro.

## What It Does
- **Monitor:** Detects the local Git workspace (`LocalGitAdapter`), GitHub repository/CI runs (`LiveGitHubAdapter`), and Vercel deployments/build logs (`LiveVercelAdapter`), plus an isolated **Demo Mode** (`acme-cloud/billing-edge`) for credential-free evaluation.
- **Correlate:** Links failed Vercel deployments to exact 40-character GitHub commit SHAs, changed files, and CI runs—explicitly flagging uncertainty when SHA matches are unavailable.
- **Investigate via Kiro MCP:** Exposes 8 read-only tools over `stdio` (`@kirorelay/mcp-server`, bundled in the VSIX as `media/mcp/cli.mjs` and packaged as a Kiro Power in `powers/kirorelay/`) backed by a cross-platform workspace state bridge (`~/.kirorelay/registry.json`).
- **Recover & Verify:** Enforces a deterministic 13-state lifecycle with SHA-256 source-change fingerprinting, explicit human approval gates, authorized test execution, commit-tree verification, and strict deployment readiness/promotion checks.

## How We Built It
- **Monorepo:** TypeScript + npm workspaces (`apps/extension`, `apps/webview`, `packages/contracts`, `packages/core`, `packages/provider-adapters`, `packages/mcp-server`, `packages/demo-data`, `packages/ui`).
- **Frontend:** React 19 + Vite + Lucide icons + Motion (`bounce: 0` springs), Arctic Blue (Light) & Midnight Blue (Dark) themes, container queries (260px–1440px), and `prefers-reduced-motion` support.
- **Security:** `SecretStorage`-only token persistence, strict webview CSP with cryptographic nonces, `zod` IPC & snapshot validation, `execFile` fixed-arg Git/test execution, and `<untrusted_data>` wrapping with secret redaction.

## Challenges We Ran Into
- Avoiding silent fallback to demo data in the MCP server by building an atomic, cross-platform workspace registry bridge with runtime `zod` validation.
- Preventing approval reuse and timestamp race conditions by binding SHA-256 approvals to untruncated working-tree + untracked file fingerprints and recording a pre-push `recoveryBaselineAt` timestamp.
- Resolving a TypeScript 5.8 recursive type-instantiation OOM in `@modelcontextprotocol/sdk` + `zod` tool registration.

## Accomplishments We're Proud Of
- Zero-credential public browser demo sharing 100% of UI components with the IDE extension.
- 23 passing Vitest tests (unit, `fast-check` property-based, and live-bridge stdio tests against the VSIX-bundled `media/mcp/cli.mjs`) and 2 passing Playwright responsive/E2E tests.
- Packaged and CLI-installed `kirorelay-0.1.0.vsix` on Kiro `1.5.11`.

## What's Next
- Live end-to-end recovery verification on a disposable Vercel project inside Kiro IDE GUI.
- Optional P2 integrations (Sentry, Supabase, Linear, Docker) once P0 live validation is complete.

## Built With
TypeScript, React, Vite, VS Code Extension API, Model Context Protocol (`@modelcontextprotocol/sdk`), Zod, Vitest, Playwright, `fast-check`, GitHub REST API, Vercel REST API, Kiro IDE.

## Meaningful Kiro Usage
- **Specs:** `.kiro/specs/production-recovery-engine/{requirements,design,tasks}.md`
- **Steering:** `.kiro/steering/architecture-and-security.md`
- **Hooks:** `.kiro/hooks/verify-on-edit.kiro.hook`
- **MCP & Power:** `.kiro/settings/mcp.json` and `powers/kirorelay/`

## Links
- **GitHub Repository:** https://github.com/thiraviyarajr2007-dotcom/kirorelay
- **Public Browser Demo:** `[INSERT_VERCEL_PRODUCTION_URL_AFTER_DEPLOY]`
- **GitHub v0.1.0 Pre-Release:** `[INSERT_GITHUB_RELEASE_URL_AFTER_PUBLISH]`
- **Demo Video (<3 min):** `[INSERT_YOUTUBE_URL_AFTER_RECORDING]`
