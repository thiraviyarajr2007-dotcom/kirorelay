# Requirements: KiroRelay Production Recovery Engine

## Requirement 1: Workspace & Provider Intelligence
- **WHEN** a workspace is opened in Kiro/VS Code, **THE SYSTEM SHALL** detect the Git repository root, HTTPS/SSH GitHub remote (`owner/repo`), active branch, full HEAD SHA, detached HEAD state, and working-tree changes using `execFile` with fixed argument arrays.
- **WHEN** GitHub or Vercel tokens are configured via native password input, **THE SYSTEM SHALL** store them exclusively in `SecretStorage` and fetch live repository, CI workflow, project, deployment, and build log telemetry.

## Requirement 2: Evidence-Based Incident Correlation
- **WHEN** a Vercel deployment enters `error` state, **THE SYSTEM SHALL** correlate it to the exact 40-character commit SHA when available, attach matching CI runs and redacted build log excerpts, and explicitly flag `uncertain` correlation when exact SHA matching is unavailable.
- **THE SYSTEM SHALL** never mix `demo` provenance records into `live` incidents.

## Requirement 3: Safe Recovery & Verification
- **THE SYSTEM SHALL** require human approval matching the current `diffHash` before test execution and require `exitCode === 0` (`failed === 0`) before deployment transitions.
- **THE SYSTEM SHALL** reject `recovered` transitions unless `targetProjectId`, `targetEnvironment`, exact 40-character `targetCommitSha`, `ready` status, and `provenance` all match.

## Requirement 4: Read-Only MCP Server & Kiro Power
- **THE SYSTEM SHALL** expose 8 read-only MCP tools over `stdio` with `zod` input validation, secret redaction, and `<untrusted_data>` boundaries, without writing debug logs to `stdout`.
