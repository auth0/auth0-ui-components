import { describe, it, expect } from 'vitest';

import { createMfaStepUpError } from '../../services/mfa-step-up/mfa-step-up-api-error';
import {
  isNetworkError,
  isNotifiableError,
  isUnmetRequirementsError,
  isUnmetRequirementsResponse,
  readJsonBody,
  resolveErrorMessage,
} from '../error-utils';

describe('isNotifiableError', () => {
  describe('falsy errors', () => {
    it.each([
      { value: null, description: 'null' },
      { value: undefined, description: 'undefined' },
      { value: false, description: 'false' },
      { value: 0, description: '0' },
      { value: '', description: 'empty string' },
    ])('should return false for $description', ({ value }) => {
      expect(isNotifiableError(value)).toBe(false);
    });
  });

  describe('MFA step-up errors', () => {
    it('should return false for error with mfa_required error field', () => {
      expect(isNotifiableError({ error: 'mfa_required' })).toBe(false);
    });

    it('should return false for error with mfa_required nested in body', () => {
      expect(isNotifiableError({ body: { error: 'mfa_required' } })).toBe(false);
    });

    it('should return false for a failed step-up', () => {
      expect(isNotifiableError(createMfaStepUpError('unavailable'))).toBe(false);
    });
  });

  describe('5xx server errors', () => {
    it.each([500, 502, 503, 504, 599])('should return false for %i status', (status) => {
      expect(isNotifiableError({ status })).toBe(false);
    });

    it('should return false for 500 error via body.status', () => {
      expect(isNotifiableError({ body: { status: 500 } })).toBe(false);
    });

    it('should return false for 503 error via statusCode', () => {
      expect(isNotifiableError({ statusCode: 503 })).toBe(false);
    });
  });

  describe('notifiable errors', () => {
    it.each([400, 401, 403, 404, 409, 422, 429])('should return true for %i status', (status) => {
      expect(isNotifiableError({ status })).toBe(true);
    });

    it('should return true for a plain Error instance', () => {
      expect(isNotifiableError(new Error('Something went wrong'))).toBe(true);
    });

    it('should return true for a string error', () => {
      expect(isNotifiableError('network error')).toBe(true);
    });

    it('should return true for an object without a status code', () => {
      expect(isNotifiableError({ message: 'unknown failure' })).toBe(true);
    });

    it('should return true for a plain truthy object with no status', () => {
      expect(isNotifiableError({})).toBe(true);
    });
  });
});

describe('resolveErrorMessage', () => {
  const FALLBACK = 'Something went wrong';

  describe('API error with body.detail', () => {
    it('should return body.detail when present', () => {
      const error = { body: { detail: 'Discovery failure: test.okta.com' } };
      expect(resolveErrorMessage(error, FALLBACK)).toBe('Discovery failure: test.okta.com');
    });

    it('should skip body.detail when it is an empty string and fall through to fallback', () => {
      const error = { body: { detail: '' } };
      expect(resolveErrorMessage(error, FALLBACK)).toBe(FALLBACK);
    });

    it('should prefer body.detail over error.message when both exist', () => {
      const error = { body: { detail: 'API detail message' }, message: 'Error message' };
      expect(resolveErrorMessage(error, FALLBACK)).toBe('API detail message');
    });
  });

  describe('Error instance', () => {
    it('should return error.message for a plain Error', () => {
      expect(resolveErrorMessage(new Error('Network timeout'), FALLBACK)).toBe('Network timeout');
    });

    it('should return error.message for a subclass of Error', () => {
      class CustomError extends Error {}
      expect(resolveErrorMessage(new CustomError('Custom failure'), FALLBACK)).toBe(
        'Custom failure',
      );
    });

    it('should return empty string when error.message is empty string', () => {
      expect(resolveErrorMessage(new Error(''), FALLBACK)).toBe('');
    });
  });

  describe('string error', () => {
    it('should return the string directly', () => {
      expect(resolveErrorMessage('quota exceeded', FALLBACK)).toBe('quota exceeded');
    });

    it('should return empty string for an empty string', () => {
      expect(resolveErrorMessage('', FALLBACK)).toBe('');
    });
  });

  describe('fallback', () => {
    it.each([
      { value: null, description: 'null' },
      { value: undefined, description: 'undefined' },
      { value: 123, description: 'number' },
      { value: true, description: 'boolean' },
      { value: [], description: 'array' },
      { value: {}, description: 'empty object' },
      { value: { body: {} }, description: 'API error without detail' },
      { value: { body: { status: 400 } }, description: 'API error with status but no detail' },
    ])('should return fallback for $description', ({ value }) => {
      expect(resolveErrorMessage(value, FALLBACK)).toBe(FALLBACK);
    });
  });
});

describe('isNetworkError', () => {
  describe('network TypeErrors', () => {
    it.each([
      'Failed to fetch',
      'NetworkError when attempting to fetch resource',
      'Load failed',
      'network request failed',
    ])('should return true for "%s"', (message) => {
      expect(isNetworkError(new TypeError(message))).toBe(true);
    });
  });

  describe('SDK-wrapped network errors', () => {
    it('should return true for a plain Error with "Failed to fetch" message (SDK-copied message)', () => {
      expect(isNetworkError(new Error('Failed to fetch'))).toBe(true);
    });

    it('should return true for an Error whose cause is a network TypeError', () => {
      const cause = new TypeError('Failed to fetch');
      const wrapped = Object.assign(new Error(''), { cause });
      expect(isNetworkError(wrapped)).toBe(true);
    });
  });

  describe('non-network errors', () => {
    it('should return false for an Error with an HTTP status code', () => {
      const err = Object.assign(new Error('Failed to fetch'), { status: 400 });
      expect(isNetworkError(err)).toBe(false);
    });

    it('should return false for a TypeError with an HTTP status code', () => {
      const err = Object.assign(new TypeError('Failed to fetch'), { status: 400 });
      expect(isNetworkError(err)).toBe(false);
    });

    it('should return false for a TypeError with an unrelated message', () => {
      expect(isNetworkError(new TypeError('Cannot read properties of undefined'))).toBe(false);
    });

    it('should return false for a plain Error with an unrelated message', () => {
      expect(isNetworkError(new Error('Something went wrong'))).toBe(false);
    });

    it.each([null, undefined, 'string error', { message: 'fetch' }])(
      'should return false for non-Error values',
      (value) => {
        expect(isNetworkError(value)).toBe(false);
      },
    );
  });
});

describe('readJsonBody', () => {
  it('reads the JSON body of a response and leaves the response readable', async () => {
    const response = new Response(JSON.stringify({ error: 'x' }), { status: 401 });

    await expect(readJsonBody(response)).resolves.toEqual({ error: 'x' });
    await expect(response.json()).resolves.toEqual({ error: 'x' });
  });

  it('returns undefined for a body that is not JSON', async () => {
    await expect(readJsonBody(new Response('plain text'))).resolves.toBeUndefined();
  });

  it('returns undefined for a body that was read already', async () => {
    const response = new Response('{}');
    await response.text();

    await expect(readJsonBody(response)).resolves.toBeUndefined();
  });

  it.each([null, undefined, {}, 'text'])(
    'returns undefined for %s, which is not a response',
    async (value) => {
      await expect(readJsonBody(value)).resolves.toBeUndefined();
    },
  );
});

describe('unmet authentication requirements', () => {
  const unmet = { error: 'unmet_authentication_requirements' };

  it.each([unmet, { data: unmet }, Object.assign(new Error('x'), unmet)])(
    'recognizes the error wherever the code sits',
    (error) => {
      expect(isUnmetRequirementsError(error)).toBe(true);
    },
  );

  it.each([null, undefined, 'text', { error: 'invalid_grant' }])(
    'does not take %s for it',
    (error) => {
      expect(isUnmetRequirementsError(error)).toBe(false);
    },
  );

  it('recognizes a failed response whose body carries the code', async () => {
    const response = new Response(JSON.stringify(unmet), { status: 401 });

    await expect(isUnmetRequirementsResponse(response)).resolves.toBe(true);
  });

  it.each([
    ['a successful response', new Response(JSON.stringify(unmet), { status: 200 })],
    ['another OAuth error', new Response('{"error":"invalid_grant"}', { status: 401 })],
    ['a plain-text 401', new Response('expired', { status: 401 })],
  ])('does not take %s for it', async (_name, response) => {
    await expect(isUnmetRequirementsResponse(response)).resolves.toBe(false);
  });

  it('does not take something that is not a response for it', async () => {
    await expect(isUnmetRequirementsResponse(unmet)).resolves.toBe(false);
  });
});
