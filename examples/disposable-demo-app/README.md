# KiroRelay Disposable Live Test Application

A minimal standalone Node.js + Vite + Vitest target used to demonstrate a controlled production build failure and verified recovery in KiroRelay without affecting KiroRelay itself or any production service.

## Local Setup

1. Copy this folder to a new separate directory and initialize a fresh Git repository:
   ```bash
   npm install
   npm test
   npm run build
   ```
2. Push to a disposable GitHub repository and link it to a new Vercel project. Verify the initial `READY` deployment.

## Controlled Build Failure & Recovery Drill

1. **Introduce a harmless build failure:** In `src/main.ts`, change `formatServiceBanner('us-east-1', '1.0.0')` to `formatServiceBanner('us-east-1', 100)` (a TypeScript type error `TS2345` caught by `tsc --noEmit && vite build`).
2. **Commit & push** to trigger a real failed Vercel deployment.
3. **Investigate in KiroRelay:**
   - Open the disposable repo in Kiro IDE with KiroRelay connected to GitHub & Vercel (`SecretStorage`).
   - Observe the failed deployment correlated to the exact commit SHA + build logs.
   - Click **Copy Kiro MCP Prompt** and ask Kiro Chat to inspect via `kirorelay_get_active_incident` and `kirorelay_get_build_logs`.
4. **Repair & Verify:**
   - Apply Kiro's fix (`'1.0.0'`), click **Record Working-Tree Fix**, **Approve Recorded Fix**, and **Run Authorized `npm run test`**.
   - Commit and push the approved fix, click **Record Pushed HEAD Commit SHA**, and click **Verify Live Vercel Deployment** once Vercel reaches `READY`.
