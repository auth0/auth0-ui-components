/**
 * Keys of `mfaStepUpSettings.screens` for what the dialog shows around the steps. Pass a screen
 * under one of them to replace the built-in one, as for a step.
 */
export const MFA_STATE = {
  /** The user passed MFA, before the dialog closes. */
  verified: 'state.verified',
  /** The flow cannot go on. `snapshot.reason` says why, and `machine.cancel()` closes the dialog. */
  unavailable: 'state.unavailable',
} as const;
