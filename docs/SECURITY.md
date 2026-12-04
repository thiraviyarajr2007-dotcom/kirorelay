# KiroRelay Security Architecture

- **Credential Isolation:** GitHub and Vercel tokens are collected via `vscode.window.showInputBox({ password: true })` and stored in `vscode.ExtensionContext.secrets` (`SecretStorage`). Tokens are never sent to the webview, never stored in `localStorage`, and never written to `kirorelay-state.json` or exported recovery contexts.
- **Webview Content Security Policy:** Strict `default-src 'none'`, per-render cryptographic script `nonce`, no `eval`, no remote scripts.
- **Runtime IPC Validation:** Every webview-to-host message is validated with `WebviewToHostMessageSchema` (`zod`). External links are restricted to `https://`.
- **Command Execution Safety:** `LocalGitAdapter` uses `execFile` with fixed argument arrays—never shell interpolation or provider-supplied commands.
- **Prompt Injection & Secret Redaction:** `redactSensitiveText()` strips GitHub, Vercel, AWS, Slack, OpenAI/Anthropic, Bearer, and basic-auth credentials from logs, commit messages, diffs, and error messages. `wrapUntrustedData()` bounds untrusted logs and diffs in `<untrusted_data>` tags for MCP consumption.
- **Human Approval Gates:** Proposed fix approvals are bound to `diffHash`; editing the diff invalidates prior approval. Test execution (`exitCode === 0`) is required before deployment transitions, and recovery requires matching project, environment, 40-char commit SHA, and provenance.
