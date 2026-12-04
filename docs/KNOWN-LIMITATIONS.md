# Known Limitations

1. **Kiro IDE GUI Runtime:** While `kiro` CLI (`1.5.11`) is present on the build machine, interactive GUI verification of the `.vsix` sidebar/webview inside a live Kiro IDE window requires manual launch and visual confirmation by the developer.
2. **Live Provider Tokens:** Live GitHub and Vercel API calls require user-supplied tokens stored in `SecretStorage` (`kirorelay.connectGitHub` / `kirorelay.connectVercel`); unauthenticated users and the public Vercel browser preview run in Demo Mode.
3. **Kiro Chat Invocation:** Kiro does not expose a public extension API to programmatically submit a chat message into Kiro's agent panel; therefore, KiroRelay provides a transparent **Copy Kiro MCP Prompt** action backed by `.kiro/settings/mcp.json` and `powers/kirorelay/`.
4. **Live Workspace Edit/Commit Execution:** In live mode, Kiro agent edits and git commits are performed in Kiro Chat with explicit user approval rather than automated by the extension host.
