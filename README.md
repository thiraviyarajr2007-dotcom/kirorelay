# KiroRelay

**From code to production. Without leaving Kiro.**

> **Monitor. Understand. Recover. Verify.**

KiroRelay is an open-source, workspace-aware developer operations and incident recovery extension for the **Kiro IDE** (and VS Code-compatible hosts), built for the **Kiroween 2026 Hackathon** (Frankenstein category).

## Product Overview

Developers routinely switch between their IDE, GitHub, CI workflows, Vercel deployments, and AI chat to diagnose a failed release. KiroRelay unifies local Git state, GitHub commits/CI, Vercel deployments/build logs, and a read-only **Model Context Protocol (MCP)** server inside the IDE—turning deployment failures into a structured, human-approved recovery workflow.

## Public Interactive Browser Demo

The standalone webview (`apps/webview`, configured via `vercel.json`) runs in **isolated Demo Mode** without credentials and never accesses IDE-stored tokens:

```bash
npm ci
npm run dev
```

## VSIX Installation

Download `kirorelay-0.1.0.vsix` from **GitHub Releases** (or build from source with `npm run build && npm run package:extension`) and install:

```bash
kiro --install-extension apps/extension/kirorelay-0.1.0.vsix --force
```

## Connecting GitHub & Vercel (Live Mode)

1. Open the **KiroRelay** Activity Bar view or run `KiroRelay: Open Operations`.
2. Run `KiroRelay: Connect GitHub (SecretStorage)` and `KiroRelay: Connect Vercel (SecretStorage)` (or use **MCP Connections** -> **Connect Token**).
3. Tokens are entered via native masked IDE password prompts and stored exclusively in `SecretStorage`—never in `localStorage`, config files, or MCP state exports.
4. For team-scoped Vercel projects, enter your optional **Vercel Team ID** in **Settings** and select your project in **Deployment Center**.

## Arbitrary-Repository MCP Setup

KiroRelay's extension writes each workspace's redacted snapshot atomically to `globalStorageUri` and registers it in `~/.kirorelay/registry.json` (`%USERPROFILE%\.kirorelay\registry.json` on Windows, `0700`/`0600` permissions on POSIX).

To use the KiroRelay MCP server in **any** developer repository:

- Locate the VSIX-bundled executable inside your installed extension folder (`~/.kiro/extensions/kirorelay.kirorelay-0.1.0/media/mcp/cli.mjs` on macOS/Linux, `%USERPROFILE%\.kiro\extensions\kirorelay.kirorelay-0.1.0\media\mcp\cli.mjs` on Windows).
- Add to that repository's `.kiro/settings/mcp.json`:
  ```json
  {
    "mcpServers": {
      "kirorelay": {
        "command": "node",
        "args": ["<path-to-installed-extension>/media/mcp/cli.mjs"],
        "disabled": false,
        "autoApprove": []
      }
    }
  }
  ```
- Inside the KiroRelay source repository itself, `.kiro/settings/mcp.json` uses `./packages/mcp-server/dist/cli.js`.

## Kiro Power Installation

The KiroRelay Power bundle is located at [`powers/kirorelay/`](./powers/kirorelay/) (`plugin.json`, `POWER.md`, `mcp.json`, `skills/production-recovery/SKILL.md`). Install it via Kiro's local Power/Plugin installation flow. *(Note: Interactive Power activation inside a live Kiro IDE chat window has not yet been manually verified in this environment.)*

## Human-in-the-Loop Recovery Workflow

1. Detect a failed Vercel deployment and correlate it to the exact GitHub commit SHA and build logs.
2. Copy the Kiro MCP investigation prompt and diagnose in Kiro Chat using read-only MCP tools (`kirorelay_get_active_incident`, `kirorelay_get_build_logs`).
3. **Record Working-Tree Fix** (computes full SHA-256 fingerprint over tracked diff + untracked files and sets `recoveryBaselineAt`).
4. **Approve Recorded Fix** (explicit human gate bound to the SHA-256 digest).
5. **Run Authorized `npm run test`** (requires trusted workspace, modal confirmation, and pre/post-test working-tree fingerprint verification).
6. Commit & push the approved change, then **Record Pushed HEAD Commit SHA** (verifies the committed tree matches the approved & tested change).
7. **Verify Live Vercel Deployment** (confirms `READY` status, project/environment/branch/SHA match, domain alias promotion, and optional bounded HTTPS health check).

## Capability Matrix

| Capability | Status |
|---|---|
| Core state machine, SHA-256 approvals, redaction, `zod` IPC | **Implemented & Unit/PBT-Tested** |
| Cross-platform Extension-to-MCP State Bridge (`registry.json`) | **Implemented & Stdio Integration-Tested** |
| `LocalGitAdapter` (workspace detection, `git diff`, commit verification) | **Live-Verified** (local Git repos) |
| `LiveGitHubAdapter` & `LiveVercelAdapter` | **Implemented & Mock-Tested** (requires user tokens for live API) |
| Shared Webview UI & Demo Recovery Engine | **Implemented & Playwright E2E-Tested** |
| Kiro CLI VSIX Installation (`kiro --install-extension`) | **Live-Verified** on Kiro `1.5.11` |
| Interactive Kiro IDE GUI & Live Disposable App Recovery | **Manual Verification Pending** (sample app in `examples/disposable-demo-app/`) |

## Architecture & Security

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), [`docs/SECURITY.md`](./docs/SECURITY.md), [`docs/MCP-TOOLS.md`](./docs/MCP-TOOLS.md), and [`docs/KNOWN-LIMITATIONS.md`](./docs/KNOWN-LIMITATIONS.md).

## License

MIT — see [`LICENSE`](./LICENSE).
