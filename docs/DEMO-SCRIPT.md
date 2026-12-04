# KiroRelay Demo Script (< 3 Minutes)

1. **0:00–0:30 — Problem & Workspace:** Open Kiro IDE on a project with KiroRelay installed in the Activity Bar. Show Project Pulse detecting a failed production deployment (`attention_required` / `Live Mode` or `Demo Mode`).
2. **0:30–1:15 — Correlation & Evidence:** Open **Incident Recovery** and **Deployment Center** to show exact commit SHA correlation, redacted stderr build logs, and separation of Facts vs. Hypothesis.
3. **1:15–2:00 — Kiro Investigation via MCP Power:** Click **Copy Kiro MCP Prompt** and run it in Kiro Chat. Show Kiro invoking `kirorelay_get_active_incident` and `kirorelay_get_build_logs`, inspecting `src/config/env.ts`, and proposing a minimal fix.
4. **2:00–2:45 — Human Approval, Tests & Verified Recovery:** Approve the proposed fix, run tests (`exitCode: 0`), monitor the subsequent deployment, and confirm `kirorelay_verify_deployment_recovery` marks the incident `Recovered`.
