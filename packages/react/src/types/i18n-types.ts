/**
 * Internationalization configuration types.
 * @module i18n-types
 */

/** i18n configuration for Auth0 components. */
export interface I18nOptions {
  /**
   * The current language code (e.g., 'en-US', 'es-ES').
   *
   * Note: the bundled `fr` and `ja` translations are deprecated and will be removed in the next
   * major version. Passing `fr` or `ja` without `translations` for that language logs a one-time
   * warning. Supply your own strings through `translations` instead. See https://auth0.com/docs/get-started/universal-components/web/auth0-component-provider
   */
  currentLanguage: string;
  fallbackLanguage?: string;
  translations?: Record<string, Record<string, unknown>>;
}
