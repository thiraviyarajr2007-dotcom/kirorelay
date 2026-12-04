import type {
  IncidentRecord,
  IncidentState,
  IncidentTransitionEvent,
  ProposedFix,
} from '@kirorelay/contracts';
import { computeSha256Hex } from './redaction.js';

export const ALLOWED_INCIDENT_TRANSITIONS: Record<IncidentState, readonly IncidentState[]> = {
  detected: ['evidence_collecting', 'cancelled'],
  evidence_collecting: ['ready_for_investigation', 'failed', 'cancelled'],
  ready_for_investigation: ['investigating', 'unresolved', 'cancelled'],
  investigating: ['fix_proposed', 'unresolved', 'failed', 'cancelled'],
  fix_proposed: ['awaiting_approval', 'investigating', 'unresolved', 'cancelled'],
  awaiting_approval: ['testing', 'fix_proposed', 'unresolved', 'cancelled'],
  testing: ['awaiting_deployment', 'fix_proposed', 'failed', 'cancelled'],
  awaiting_deployment: ['verifying', 'failed', 'cancelled'],
  verifying: ['recovered', 'unresolved', 'failed', 'cancelled'],
  recovered: [],
  unresolved: ['investigating', 'cancelled'],
  failed: ['investigating', 'unresolved', 'cancelled'],
  cancelled: [],
};

export const TERMINAL_INCIDENT_STATES: ReadonlySet<IncidentState> = new Set([
  'recovered',
  'cancelled',
]);

export const INCIDENT_STATE_LABELS: Record<IncidentState, string> = {
  detected: 'Detected',
  evidence_collecting: 'Evidence collecting',
  ready_for_investigation: 'Ready for investigation',
  investigating: 'Investigating',
  fix_proposed: 'Fix proposed',
  awaiting_approval: 'Awaiting approval',
  testing: 'Testing',
  awaiting_deployment: 'Awaiting deployment',
  verifying: 'Verifying',
  recovered: 'Recovered',
  unresolved: 'Unresolved',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export interface TransitionResult {
  ok: boolean;
  incident?: IncidentRecord;
  error?: string;
}

export function canTransitionIncident(
  fromState: IncidentState,
  toState: IncidentState
): boolean {
  return ALLOWED_INCIDENT_TRANSITIONS[fromState].includes(toState);
}

export function setProposedFix(
  incident: IncidentRecord,
  fix: Omit<ProposedFix, 'diffHash' | 'approvedByHuman' | 'approvedDiffHash' | 'approvedAt'>,
  sourceFingerprint?: string,
  baselineAt: string = new Date().toISOString()
): IncidentRecord {
  const diffHash = sourceFingerprint ?? computeSha256Hex(fix.diffPreview);
  // Changing the proposed fix invalidates any previous approval and test evidence,
  // and establishes the recovery baseline timestamp prior to commit/push.
  return {
    ...incident,
    testResult: null,
    verification: {
      ...incident.verification,
      recoveryBaselineAt: baselineAt,
    },
    proposedFix: {
      ...fix,
      diffHash,
      approvedByHuman: false,
      approvedDiffHash: null,
      approvedAt: null,
    },
  };
}

export function approveProposedFix(
  incident: IncidentRecord,
  approvedAt: string = new Date().toISOString()
): TransitionResult {
  if (TERMINAL_INCIDENT_STATES.has(incident.state)) {
    return { ok: false, error: `Cannot approve fix in terminal state "${incident.state}".` };
  }
  if (!incident.proposedFix) {
    return { ok: false, error: 'No proposed fix exists to approve.' };
  }
  const currentHash = incident.proposedFix.diffHash || computeSha256Hex(incident.proposedFix.diffPreview);
  return {
    ok: true,
    incident: {
      ...incident,
      verification: {
        ...incident.verification,
        recoveryBaselineAt: incident.verification.recoveryBaselineAt ?? approvedAt,
      },
      proposedFix: {
        ...incident.proposedFix,
        diffHash: currentHash,
        approvedByHuman: true,
        approvedDiffHash: currentHash,
        approvedAt,
      },
    },
  };
}

export function transitionIncidentState(
  incident: IncidentRecord,
  targetState: IncidentState,
  actor: IncidentTransitionEvent['actor'],
  note: string,
  timestamp: string = new Date().toISOString()
): TransitionResult {
  if (incident.state === targetState) {
    return {
      ok: false,
      error: `Incident is already in state "${targetState}".`,
    };
  }

  if (!canTransitionIncident(incident.state, targetState)) {
    return {
      ok: false,
      error: `Invalid state transition from "${incident.state}" to "${targetState}".`,
    };
  }

  if (targetState === 'testing' && incident.state === 'awaiting_approval') {
    const fix = incident.proposedFix;
    if (
      !fix ||
      !fix.approvedByHuman ||
      !fix.approvedDiffHash ||
      fix.approvedDiffHash !== fix.diffHash
    ) {
      return {
        ok: false,
        error:
          'Valid human approval matching the current proposed fix SHA-256 diff digest is required before running tests.',
      };
    }
  }

  if (targetState === 'awaiting_deployment' && incident.state === 'testing') {
    const testResult = incident.testResult;
    if (!testResult || testResult.status !== 'passed' || testResult.failed > 0 || testResult.exitCode !== 0) {
      return {
        ok: false,
        error: 'Successful test execution (0 failures, exit code 0) is required before deployment.',
      };
    }
    if (
      incident.proposedFix &&
      testResult.testedDiffHash &&
      testResult.testedDiffHash !== incident.proposedFix.diffHash
    ) {
      return {
        ok: false,
        error: 'Test evidence does not match the current proposed fix SHA-256 digest.',
      };
    }
  }

  if (targetState === 'recovered') {
    const v = incident.verification;
    if (v.provenance !== incident.provenance) {
      return {
        ok: false,
        error: `Provenance mismatch: "${v.provenance}" verification cannot resolve a "${incident.provenance}" incident.`,
      };
    }
    if (!incident.proposedFix?.approvedByHuman || incident.proposedFix.approvedDiffHash !== incident.proposedFix.diffHash) {
      return {
        ok: false,
        error: 'Cannot verify recovery without a valid human-approved fix.',
      };
    }
    if (!incident.testResult || incident.testResult.status !== 'passed' || incident.testResult.failed > 0 || incident.testResult.exitCode !== 0) {
      return {
        ok: false,
        error: 'Cannot verify recovery without passing test execution evidence.',
      };
    }
    if (!v.verified || v.targetDeploymentStatus !== 'ready' || !v.targetDeploymentId) {
      return {
        ok: false,
        error:
          'Cannot mark incident as recovered until a corresponding deployment is verified as ready.',
      };
    }
    if (v.targetDeploymentId === incident.failedDeploymentId) {
      return {
        ok: false,
        error: 'Recovery deployment ID cannot be the original failed deployment ID.',
      };
    }
    if (!v.targetProjectId || v.targetProjectId !== v.expectedProjectId) {
      return {
        ok: false,
        error: `Verification project mismatch: expected "${v.expectedProjectId}", got "${v.targetProjectId ?? 'none'}".`,
      };
    }
    if (v.expectedRepositoryFullName && v.targetRepositoryFullName !== v.expectedRepositoryFullName) {
      return {
        ok: false,
        error: `Verification repository mismatch: expected "${v.expectedRepositoryFullName}", got "${v.targetRepositoryFullName ?? 'none'}".`,
      };
    }
    if (!v.targetEnvironment || v.targetEnvironment !== v.expectedEnvironment) {
      return {
        ok: false,
        error: `Verification environment mismatch: expected "${v.expectedEnvironment}", got "${v.targetEnvironment ?? 'none'}".`,
      };
    }
    if (v.expectedBranch && v.targetBranch && v.targetBranch !== v.expectedBranch) {
      return {
        ok: false,
        error: `Verification branch mismatch: expected "${v.expectedBranch}", got "${v.targetBranch}".`,
      };
    }
    if (
      !incident.recoveryCommitSha ||
      !/^[a-f0-9]{40}$/i.test(incident.recoveryCommitSha) ||
      !v.targetCommitSha ||
      v.targetCommitSha !== incident.recoveryCommitSha
    ) {
      return {
        ok: false,
        error: 'Verification requires an exact 40-character recoveryCommitSha matching the deployment commit.',
      };
    }
    if (!v.verifiedAt || Number.isNaN(Date.parse(v.verifiedAt))) {
      return {
        ok: false,
        error: 'Verification requires a valid verifiedAt timestamp.',
      };
    }
    const verifiedMs = Date.parse(v.verifiedAt);
    const createdMs = Date.parse(incident.createdAt);
    if (!Number.isNaN(createdMs) && verifiedMs < createdMs) {
      return {
        ok: false,
        error: 'Verification timestamp cannot predate the incident creation timestamp.',
      };
    }
    const baselineIso = v.recoveryBaselineAt ?? v.recoveryActionRecordedAt;
    if (v.targetDeploymentCreatedAt && baselineIso) {
      const depCreatedMs = Date.parse(v.targetDeploymentCreatedAt);
      const baselineMs = Date.parse(baselineIso);
      if (!Number.isNaN(depCreatedMs) && !Number.isNaN(baselineMs) && depCreatedMs < baselineMs) {
        return {
          ok: false,
          error: 'Recovery deployment predates the recorded recovery baseline.',
        };
      }
    }
  }

  const event: IncidentTransitionEvent = {
    id: `tr-${incident.transitions.length + 1}-${Date.now()}`,
    fromState: incident.state,
    toState: targetState,
    actor,
    timestamp,
    note,
  };

  return {
    ok: true,
    incident: {
      ...incident,
      state: targetState,
      updatedAt: timestamp,
      transitions: [...incident.transitions, event],
    },
  };
}
