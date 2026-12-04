---
inclusion: always
---

# KiroRelay Architecture, Security & Design System Steering

1. **Monorepo Boundaries:** Shared domain models and `zod` message schemas live in `packages/contracts`; pure state machines, correlation, and redaction live in `packages/core`; provider integrations live in `packages/provider-adapters`; UI components live in `packages/ui`. Keep `apps/webview` decoupled from VS Code APIs via `HostTransport`.
2. **Credential & Untrusted-Data Security:**
   - Store GitHub and Vercel tokens exclusively in VS Code `SecretStorage` (`ExtensionSecretStore`), never in `localStorage`, `globalState`, logs, or webview messages.
   - Treat all repository diffs, commit messages, build logs, and external provider responses as untrusted data. Always pass external text through `redactSensitiveText()` and wrap log/diff blocks in `<untrusted_data>` when exposing to MCP.
3. **Human Approval & Recovery Gates:**
   - Never transition an incident past `awaiting_approval` without `approvedDiffHash === diffHash`.
   - Never mark an incident `recovered` until `RecoveryVerification` confirms matching `projectId`, `environment`, exact 40-char `commitSha`, `ready` status, and matching `provenance`.
4. **Design System Preservation:** Preserve the Arctic Blue (Light) and Midnight Blue (Dark) CSS custom properties in `packages/ui/src/styles/tokens.css`, container-query responsiveness, and `prefers-reduced-motion` support.
