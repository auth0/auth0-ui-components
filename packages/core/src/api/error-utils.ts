/**
 * Error utilities for filtering and extracting error information.
 * @module error-utils
 */

import { UNMET_REQUIREMENTS_ERROR } from '../services/mfa-step-up/mfa-step-up-api-constants';
import { getApiErrorCode, isMfaStepUpError } from '../services/mfa-step-up/mfa-step-up-api-error';
import { isMfaRequiredError } from '../services/mfa-step-up/mfa-step-up-api-utils';

import { hasApiErrorBody, getStatusCode } from './api-error';

/**
 * @param result - What a request returned.
 * @returns The JSON body of a `fetch` response that can still be read, taken from a clone so the
 * caller keeps its own copy. `undefined` for anything else, or for a body that is not JSON.
 */
export async function readJsonBody(result: unknown): Promise<unknown> {
  if (!(result instanceof Response) || result.bodyUsed || result.body?.locked) return undefined;
  return result
    .clone()
    .json()
    .catch(() => undefined);
}

/**
 * @param error - Whatever a request failed with.
 * @returns Whether it is an `unmet_authentication_requirements` error, which only a new login can fix.
 */
export const isUnmetRequirementsError = (error: unknown) =>
  getApiErrorCode(error) === UNMET_REQUIREMENTS_ERROR;

/**
 * @param result - What a request returned.
 * @returns Whether it is a failed response whose body says `unmet_authentication_requirements`, as
 * an auth proxy reports it.
 */
export const isUnmetRequirementsResponse = async (result: unknown) =>
  result instanceof Response && !result.ok && isUnmetRequirementsError(await readJsonBody(result));

/**
 * Returns true if the given message string looks like a browser network failure.
 * @param message - The error message string to check.
 * @returns `true` if the message matches known network failure patterns.
 */
function isNetworkErrorMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('fetch') || lower.includes('network') || lower === 'load failed';
}

/**
 * Determines whether an error is a network-level failure thrown by the browser.
 * Handles both raw `TypeError` instances and SDK-wrapped errors that copy the
 * original `TypeError` message or carry it as `cause`.
 *
 * @param error - The unknown error to evaluate.
 * @returns `true` if the error is a browser network failure.
 */
export function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (getStatusCode(error) !== undefined) return false;

  const cause = (error as { cause?: unknown }).cause;

  if (error instanceof TypeError && isNetworkErrorMessage(error.message)) {
    return true;
  }

  if (cause instanceof TypeError && isNetworkErrorMessage(cause.message)) {
    return true;
  }

  return isNetworkErrorMessage(error.message);
}

/**
 * Determines whether an error should be surfaced to the user.
 * Returns `false` for MFA step-up errors, failed step-ups and server errors (5xx) as these
 * are handled by a GateKeeper layer.
 *
 * @param error - The unknown error to evaluate.
 * @returns `true` if the error should be shown to the user; otherwise `false`.
 */
export function isNotifiableError(error: unknown): boolean {
  if (!error) return false;

  if (isMfaRequiredError(error) || isMfaStepUpError(error)) return false;

  const statusCode = getStatusCode(error);
  return !(statusCode && statusCode >= 500);
}

/**
 * Extracts a human-readable message from an unknown error.
 * Resolution order:
 * 1. `error.body.detail` (structured API error)
 * 2. `error.message` (Error instance)
 * 3. `error` itself (string)
 * 4. `fallback`
 *
 * @param error - The unknown error to extract a message from.
 * @param fallback - Message to return when no other message can be extracted.
 * @returns A human-readable error message string.
 */
export function resolveErrorMessage(error: unknown, fallback: string): string {
  if (hasApiErrorBody(error) && error.body?.detail) return error.body.detail;
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return fallback;
}
