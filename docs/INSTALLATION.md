# KiroRelay Installation Guide

## 1. Install the Kiro / VS Code Extension (`.vsix`)

1. Clean install & build:
   ```bash
   npm ci
   npm run build
   npm run package:extension
   ```
2. Install into **Kiro IDE**:
   ```bash
   kiro --install-extension apps/extension/kirorelay-0.1.0.vsix --force
   ```
   Or in VS Code:
   ```bash
   code --install-extension apps/extension/kirorelay-0.1.0.vsix --force
   ```
3. Open your project folder in Kiro, click **KiroRelay** in the Activity Bar, or run `KiroRelay: Open Operations`.

## 2. Extension-to-MCP State Bridge (Windows, macOS, Linux)

- When KiroRelay runs in Kiro/VS Code, it writes each workspace's redacted snapshot atomically to `context.globalStorageUri/workspaces/<hash>/kirorelay-state.json` and registers it in:
  - **Windows:** `%USERPROFILE%\.kirorelay\registry.json`
  - **macOS / Linux:** `~/.kirorelay/registry.json` (permissions `0700` dir / `0600` file)
- The workspace MCP config (`.kiro/settings/mcp.json`) and Power MCP config (`powers/kirorelay/mcp.json`) run `node ./packages/mcp-server/dist/cli.js` (or the VSIX-bundled `media/mcp/cli.mjs`), which automatically resolves the active workspace from `registry.json` without hardcoding machine-specific paths.
- No provider tokens are ever written to the bridge or passed to the MCP process.

## 3. Connect Live Providers (Optional)

- Run `KiroRelay: Connect GitHub (SecretStorage)` or open **MCP Connections** -> **Connect Token**.
- Run `KiroRelay: Connect Vercel (SecretStorage)` to select your Vercel project and stream live deployments/logs.
- Tokens are stored exclusively in IDE `SecretStorage` via native password prompts.

## 4. Standalone Browser Demo

```bash
npm run dev
```
Open `http://localhost:5173`. The browser preview runs in isolated Demo Mode and never accesses IDE tokens.
