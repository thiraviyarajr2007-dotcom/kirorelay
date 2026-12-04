# KiroRelay Release Checklist

- [x] Separate Git repository with MIT `LICENSE` and `package-lock.json`
- [x] Root `.kiro/` directory with genuine specs, steering, hooks, and workspace `mcp.json`
- [x] `powers/kirorelay/` Power bundle (`plugin.json`, `POWER.md`, `mcp.json`, `skills/`)
- [x] Zero credentials or tokens in repo, `localStorage`, or state exports
- [x] Portable Playwright & Vitest test paths (Windows/macOS/Linux)
- [x] `vercel.json` configured for standalone browser demo deployment
- [x] Installable `.vsix` packaged (`apps/extension/kirorelay-0.1.0.vsix`)
- [ ] Manual GUI verification in Kiro IDE window with live GitHub + Vercel tokens
- [ ] Push to public GitHub repository (`https://github.com/thiraviyarajr2007-dotcom/kirorelay`)
- [ ] Deploy browser preview to Vercel & record <3 min Kiroween demo video
