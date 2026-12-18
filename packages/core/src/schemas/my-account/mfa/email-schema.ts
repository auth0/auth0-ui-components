/**
 * Email MFA schema for email validation.
 * @module email-schema
 * @internal
 */

import { z } from 'zod';

/**
 * Creates a schema for email-based MFA contact validation with custom error message and optional custom regex.
 * @internal
 *
 * @param errorMessage - Custom error message for invalid email
 * @param customRegex - Optional custom regex for email validation
 * @returns Zod schema for email validation
 */
export const createEmailContactSchema = (errorMessage?: string, customRegex?: RegExp) =>
  z.object({
    contact: customRegex
      ? z
          .string()
          .regex(customRegex, { error: errorMessage || 'Please enter a valid email address' })
      : z.email({
          // Only the format check gets the custom text; a missing or non-string value keeps
          // the library type message, as `z.string().email({ message })` did.
          error: (issue) =>
            issue.code === 'invalid_format'
              ? errorMessage || 'Please enter a valid email address'
              : undefined,
        }),
  });

/**
 * Default schema for email-based MFA contact validation.
 * @internal
 */
export const EmailContactSchema = createEmailContactSchema();

/**
 * Type for email contact form data
 */
export type EmailContactForm = z.infer<typeof EmailContactSchema>;
