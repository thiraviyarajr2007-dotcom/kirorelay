# KiroRelay Final Release & Acceptance Checklist

## Completed & Verified
- [x] Clean `npm ci` installation
- [x] All 8 workspace builds (`npm run build`, including bundled `media/mcp/cli.mjs` and `media/webview/*`)
- [x] TypeScript type-checking (`npm run typecheck`)
- [x] Vitest unit, property-based (`fast-check`), and MCP stdio integration tests (`npm test`: 23/23 passed)
- [x] Playwright browser E2E & responsive layout tests (`2/2` passed across `260px`–`1440px`)
- [x] VSIX packaging (`apps/extension/kirorelay-0.1.0.vsix`, 17 files, 508.59 KB) + SHA-256 checksum (`apps/extension/kirorelay-0.1.0.vsix.sha256`)
- [x] Kiro CLI extension installation (`kiro --install-extension apps/extension/kirorelay-0.1.0.vsix --force` -> `kirorelay.kirorelay@0.1.0` on Kiro `1.5.11`)
- [x] Standalone `vercel.json` browser build verification (`apps/webview/dist`)
- [x] GitHub repository commit & push (`https://github.com/thiraviyarajr2007-dotcom/kirorelay`, branch `main`)
- [x] Updated `README.md`, `docs/*`, `.kiro/*`, `examples/disposable-demo-app/`, and `docs/DEVPOST-SUBMISSION.md`

## Blocked / Pending Manual User Execution
- [ ] **Kiro IDE GUI Verification:** Reload Kiro IDE (`Developer: Reload Window`), inspect Activity Bar, Project Pulse, Operations panel, Status Bar, and themes.
- [ ] **Live GitHub & Vercel Authentication:** Run `KiroRelay: Connect GitHub (SecretStorage)` and `KiroRelay: Connect Vercel (SecretStorage)` in Kiro IDE with user tokens.
- [ ] **Live Kiro Chat MCP & Power Verification:** Test `kirorelay_get_project_health` and `kirorelay_list_incidents` in Kiro Chat and verify `powers/kirorelay/` activation.
- [ ] **Public Vercel Production Deployment:** Log in to Vercel (`npx vercel login` or [vercel.com/new](https://vercel.com/new)) and deploy `thiraviyarajr2007-dotcom/kirorelay`.
- [ ] **GitHub Pre-Release (`v0.1.0`):** Authenticate `gh` or create Release `v0.1.0` on GitHub attaching `kirorelay-0.1.0.vsix` and `kirorelay-0.1.0.vsix.sha256`.
- [ ] **Controlled Live Recovery Demo & Video:** Execute `examples/disposable-demo-app/README.md` drill, record <3 min video, and submit on Devpost.
