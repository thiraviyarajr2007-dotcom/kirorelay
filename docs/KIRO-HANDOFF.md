# KiroRelay — Kiro Engineering Handoff

## 1. Product Vision

**KiroRelay** (*From code to production. Without leaving Kiro.*) is a workspace-aware developer operations platform built to run directly inside the Kiro IDE. Its core philosophy is **Monitor. Understand. Recover. Verify.**

Rather than acting as a passive dashboard, KiroRelay establishes causal links between local Git state, GitHub commits and CI runs, Vercel deployments, and production failures—assembling an evidence package for the Kiro agent and verifying recovery against actual subsequent deployment data.

---

## 2. Current Implementation Status

**Phase 1 (Foundation — Complete):**
- Monorepo architecture with strict TypeScript (`apps/extension`, `apps/webview`, `packages/contracts`, `packages/core`, `packages/demo-data`, `packages/provider-adapters`, `packages/ui`).
- Complete Arctic Blue (Light) and Midnight Blue (Dark) design system following Apple Design principles (`apple-design/SKILL.md`).
- All 8 product surfaces implemented and wired to shared deterministic state.
- Extension host scaffold (`apps/extension`) with Activity Bar view, Operations Editor Panel, 8 Command Palette commands, Status Bar indicator, strict CSP/nonce HTML, message validation, and `SecretStorage` wrapper.
- Standalone browser preview (`apps/webview`) sharing 100% of frontend components via a `BrowserMockTransport`.

**Phase 2 (Reserved for Kiro Engineering):**
- Live GitHub & Vercel OAuth/API adapters.
- Custom MCP server & Kiro Power integration.
- Native Kiro agent invocation and real source-level diagnosis/repair.
- Live deployment recovery verification and property-based tests via Kiro specs.

---

## 3. Repository Architecture

```text
KiroRelay/
  apps/
    extension/               # VS Code / Kiro extension host (esbuild -> dist/extension.js)
    webview/                 # React + Vite frontend (shared by extension & browser preview)
  packages/
    contracts/               # Domain models, provider interfaces, Webview/Host message schemas
    core/                    # Incident state machine, secret redaction, context export, status
    demo-data/               # Deterministic demo fixture (acme-cloud/billing-edge)
    provider-adapters/       # Typed GitHub/Vercel/LocalGit interfaces + demo adapters
    ui/                      # Design tokens, CSS, and accessible UI components
  docs/
    KIRO-HANDOFF.md          # This document
  tests/
    unit/                    # Vitest unit tests
    e2e/                     # Playwright browser & responsive layout tests
  .kiro/                     # Prepared directory for Kiro specs, steering, and hooks
```

---

## 4. Local Development Commands

```bash
npm install                  # Install workspace dependencies
npm run build                # Build all packages, webview, and extension bundle
npm run typecheck            # Run strict tsc --noEmit across all workspaces
npm test                     # Run Vitest unit tests
npm run dev                  # Start Vite dev server for browser preview
npm run test:e2e             # Run Playwright browser & responsive tests
npm run package:extension    # Package extension (.vsix) via @vscode/vsce
```

---

## 5. Extension Installation Instructions

1. Run `npm run build` to build `@kirorelay/webview` and copy its assets into `apps/extension/media/webview/`, then bundle `apps/extension/dist/extension.js`.
2. Run `npm run package:extension` to generate `apps/extension/kirorelay-0.1.0.vsix`.
3. Install in VS Code or Kiro IDE via `code --install-extension apps/extension/kirorelay-0.1.0.vsix` (or **Extensions: Install from VSIX...** in the Command Palette).
4. Open the **KiroRelay** icon in the Activity Bar or run `KiroRelay: Open Operations`.

*Note: Kiro IDE compatibility is assumed via standard VS Code Extension API (`^1.90.0`) and Open VSX conventions, and has not yet been tested inside a live Kiro IDE binary.*

---

## 6. Implemented UI Features

- **First-run Onboarding:** Explains workspace detection, least-privilege read-only defaults, and Demo Mode without requiring an account.
- **Project Pulse:** Evidence-based status summary (no arbitrary health scores), urgent incident CTA, Git/CI/Vercel overview, recent correlated activity.
- **GitHub Hub:** Repository metadata, branches, searchable/sortable commits with diff previews, pull requests, open issues, and GitHub Actions runs.
- **Deployment Center:** Environment filtering, deployment history, error banners, and a searchable/level-filterable `LogViewer` with highlighted error lines.
- **Incident Recovery (Flagship):** 13-state lifecycle stepper, clear separation of **Facts**, **Hypothesis**, **AI Suggestion (Demo)**, and **Verified Result**, human approval gate, test execution view, transition log, and JSON/Markdown recovery context export.
- **Unified Activity Timeline:** Chronological cross-provider feed with search, event type, environment, and status filters.
- **MCP Connections:** Status, permission scopes, read-only vs. approval-required tool indicators, and safe config previews.
- **Settings:** Theme (`light`, `dark`, `follow-ide`), accessibility toggles (`reducedMotion`, `highContrast`), refresh interval, Demo reset, and privacy guarantee.

---

## 7. Shared Contracts and State Models

All shared contracts live in `packages/contracts/src/`:
- `domain.ts`: `IncidentState` (13 states), `IncidentRecord`, `EvidenceItem` (`claimType`: `'fact' | 'hypothesis' | 'ai_suggestion' | 'verified_result'`), `DataProvenance` (`'demo' | 'live'`), `DeploymentRecord`, `WorkspaceSnapshot`, `RecoveryContextExport`.
- `providers.ts`: `GitHubProviderAdapter`, `VercelProviderAdapter`, `LocalGitProviderAdapter`.
- `messages.ts`: `HostToWebviewMessage`, `WebviewToHostMessage`, `isValidWebviewMessage()`.

State machine logic lives in `packages/core/src/incidentStateMachine.ts`:
- `ALLOWED_INCIDENT_TRANSITIONS` enforces valid transitions.
- Enforces `proposedFix.approvedByHuman === true` before transitioning `awaiting_approval -> testing`.
- Enforces `verification.verified === true && verification.targetDeploymentStatus === 'ready'` before transitioning `verifying -> recovered`.

---

## 8. Demo vs. Real Functionality Matrix

| Capability | Phase 1 (Current) | Phase 2 (Kiro Engineering) |
|---|---|---|
| Workspace detection | Real `vscode.workspace.workspaceFolders` + Demo overlay | Full local Git remote/branch/SHA matching |
| GitHub data | Deterministic demo fixtures (`DemoGitHubAdapter`) | Live GitHub REST/GraphQL API via `SecretStorage` |
| Vercel data | Deterministic demo fixtures (`DemoVercelAdapter`) | Live Vercel REST API + streaming build logs |
| Commit-to-deployment correlation | Pre-correlated demo fixture | Dynamic SHA matching + monorepo path filtering |
| Incident investigation | Deterministic state machine + demo handoff | Native Kiro agent reasoning + custom MCP tools |
| Fix application & tests | Simulated diff + simulated Vitest output | Human-approved workspace edit + real test runner |
| Recovery verification | Simulated `dpl_01J_PROD_RECOVERED` ready state | Live polling of subsequent Vercel deployment |

---

## 9. Required GitHub Provider Operations (Phase 2)

Implement `LiveGitHubAdapter implements GitHubProviderAdapter`:
1. Authenticate via GitHub OAuth or fine-grained PAT stored in `ExtensionSecretStore` (`kirorelay.github.token`).
2. `getRepository(owner, repo)`: `GET /repos/{owner}/{repo}`.
3. `listCommits(owner, repo, branch)`: `GET /repos/{owner}/{repo}/commits` + `GET /repos/{owner}/{repo}/commits/{sha}` for `files` patches.
4. `listPullRequests(owner, repo)`: `GET /repos/{owner}/{repo}/pulls`.
5. `listIssues(owner, repo)`: `GET /repos/{owner}/{repo}/issues`.
6. `listWorkflowRuns(owner, repo)`: `GET /repos/{owner}/{repo}/actions/runs`.

---

## 10. Required Vercel Provider Operations (Phase 2)

Implement `LiveVercelAdapter implements VercelProviderAdapter`:
1. Authenticate via Vercel token stored in `ExtensionSecretStore` (`kirorelay.vercel.token`).
2. `getProject(projectId)`: `GET /v9/projects/{idOrName}`.
3. `listDeployments(projectId)`: `GET /v6/deployments?projectId={projectId}`.
4. `getDeploymentLogs(deploymentId)`: `GET /v2/deployments/{id}/events` (normalize into `BuildLogLine[]`, redact secrets via `redactSensitiveText`).

---

## 11. Custom MCP Tool Proposals

Create a local `stdio` MCP server (`packages/mcp-server` or `apps/mcp-server`) exposing read-only evidence tools by default:
1. `kirorelay_get_active_incident`: Returns the current `RecoveryContextExport` wrapped with untrusted-data boundary markers.
2. `kirorelay_correlate_deployment_commit`: Matches a Vercel deployment ID to its GitHub commit SHA, changed files, and CI workflow runs.
3. `kirorelay_get_build_logs`: Returns redacted, error-highlighted build log lines for a deployment.
4. `kirorelay_verify_deployment_recovery`: Polls Vercel for a deployment matching `recoveryCommitSha` and returns verified status only when `ready`.

---

## 12. Native Kiro Integration Research Questions

1. Does Kiro IDE expose a public command or extension API to open a Kiro chat/spec session pre-seeded with `RecoveryContextExport`?
2. Can a Kiro Power bundle the KiroRelay MCP server + steering docs for on-demand activation when a deployment fails?
3. How should `.kiro/hooks/` trigger KiroRelay evidence collection automatically on `git push` without interfering with developer flow?

---

## 13. Recovery Engine Implementation Requirements

1. Never claim `recovered` until `LiveVercelAdapter` confirms a deployment with `meta.githubCommitSha === recoveryCommitSha` reaches `READY`.
2. Always require explicit developer confirmation before:
   - Applying proposed file edits to the workspace.
   - Running `git commit` or `git push`.
   - Triggering any external mutation.
3. Persist incident history locally in extension `globalState` (redacted, no secrets).

---

## 14. Security Boundaries

- **Webview CSP:** Strict `default-src 'none'`, nonce-authorized scripts only, no `eval`, no remote script origins.
- **Message Validation:** All webview-to-host messages validated by `isValidWebviewMessage()`; external URLs restricted to `https://`.
- **Credential Storage:** Real tokens stored exclusively in `vscode.ExtensionContext.secrets` (`SecretStorage`), never in `localStorage` or `globalState`.
- **Untrusted Data:** Treat all repo diffs, issue bodies, build logs, and MCP responses as untrusted data; escape HTML/Markdown and redact tokens with `redactSensitiveText()`.

---

## 15. Known Limitations (Phase 1)

- All provider data is simulated (`Demo Mode`).
- Kiro agent handoff is currently a deterministic state transition + clipboard/JSON/Markdown export rather than live Kiro agent invocation.
- Live Kiro IDE host execution was not available in this environment; extension packaging and VS Code API types were validated against `@types/vscode`.

---

## 16. Actual Test Results

*See final verification report for exact post-edit command outputs from `npm run build`, `npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run package:extension`.*

---

## 17. High-Priority Implementation Tasks for Kiro

1. Author `.kiro/specs/production-recovery-engine/requirements.md` and `design.md` with property-based tests for state transitions and redaction.
2. Implement `LiveGitHubAdapter` and `LiveVercelAdapter` using `ExtensionSecretStore`.
3. Implement the custom KiroRelay MCP server and register it in `.kiro/settings/mcp.json`.
4. Wire `kirorelay.exportRecoveryContext` / handoff button to native Kiro agent workflow.
5. Test `.vsix` installation and live recovery inside Kiro IDE.

---

## 18. Acceptance Criteria for Real End-to-End Recovery

- [ ] Pushing a broken commit triggers real Vercel failure detection in Project Pulse within polling interval.
- [ ] KiroRelay correlates the exact commit SHA, changed files, CI run, and redacted build logs.
- [ ] Kiro agent diagnoses the issue from the evidence package and proposes a minimal diff.
- [ ] Developer reviews and approves the diff; local tests execute and pass.
- [ ] Developer approves commit & push; KiroRelay monitors the new Vercel deployment until `READY`.
- [ ] Incident transitions to `recovered` with verified deployment URL and timestamp.

---

## 19. Required Manual Steps

1. Create a public GitHub repository for KiroRelay and push the initialized repo.
2. Configure GitHub OAuth / PAT and Vercel Token in Kiro IDE during Phase 2 testing.
3. Deploy the standalone browser preview (`apps/webview`) to a public URL for the hackathon submission.
4. Record the <3 minute Kiroween demonstration video showing Kiro specs, hooks, MCP, and live recovery.

---

## 20. Hackathon Release Checklist

- [x] Separate Git repository initialized with MIT `LICENSE`
- [x] Root `.kiro/` directory present and tracked in Git
- [x] No credentials, tokens, or private data committed
- [ ] Meaningful Kiro usage (specs, steering, hooks, MCP) completed in Phase 2
- [ ] Public GitHub repository URL ready
- [ ] Functional application preview URL deployed
- [ ] Demo video (<3 min) recorded and published
- [ ] Submitted to Kiroween 2026 (Frankenstein category) before December 5, 2026, 3:30 AM IST
