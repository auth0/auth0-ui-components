import type { BrowserContext, Locator, Page } from '@playwright/test';

import { env } from '../env';

export class OktaSignInPage {
  constructor(readonly page: Page) {}

  get usernameInput(): Locator {
    return this.page.getByLabel(/username/i);
  }

  get nextButton(): Locator {
    return this.page.getByRole('button', { name: /^next$/i });
  }

  get passwordInput(): Locator {
    return this.page.locator('input[type="password"]');
  }

  get submitButton(): Locator {
    return this.page.getByRole('button', { name: /^(verify|sign in)$/i });
  }

  isOnOkta(): boolean {
    return !this.page.isClosed() && new URL(this.page.url()).hostname === env.FT_OKTA_DOMAIN;
  }

  // An existing Okta session skips the form, so leaving Okta (or the window closing) also counts as done.
  async signIn(): Promise<void> {
    if (!this.isOnOkta()) return;
    await Promise.any([
      this.usernameInput.waitFor({ state: 'visible' }),
      this.page.waitForURL((url) => url.hostname !== env.FT_OKTA_DOMAIN),
      this.page.waitForEvent('close'),
    ]);
    if (!this.isOnOkta()) return;

    await this.usernameInput.fill(env.FT_OKTA_SSO_USER_EMAIL);
    if (await this.nextButton.isVisible()) await this.nextButton.click();

    await this.passwordInput.fill(env.FT_OKTA_SSO_USER_PASSWORD);
    await this.submitButton.click();
  }
}

// Okta cookies must not leak into the shared worker session that the auth fixture writes back.
export async function clearOktaCookies(context: BrowserContext): Promise<void> {
  const oktaHost = env.FT_OKTA_DOMAIN;
  const domains = new Set(
    (await context.cookies())
      .map((cookie) => cookie.domain)
      .filter((domain) => {
        const bare = domain.replace(/^\./, '');
        return oktaHost === bare || oktaHost.endsWith(`.${bare}`);
      }),
  );
  for (const domain of domains) await context.clearCookies({ domain });
}
