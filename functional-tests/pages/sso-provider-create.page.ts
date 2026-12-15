import { expect, type Locator, type Page } from '@playwright/test';

import { env } from '../env';
import { t } from '../lib/i18n';

/**
 * The create wizard is three steps (select strategy → details → configure) driven by
 * async react-hook-form validation, and a click that lands while a step is still
 * mounting or validating is silently dropped. Filling a later step's field straight
 * after clicking through therefore fails as "field never appeared", 30s later, with no
 * indication that the wizard simply never advanced.
 *
 * So every transition here is explicit: advance, confirm the next step rendered, and
 * re-issue the click while the previous step is still on screen.
 */

// How long a single wizard step gets to appear before the whole flow is called stuck.
const STEP_TIMEOUT_MS = 20_000;
// Per-attempt budget inside a retry loop — short, so a stalled click is retried, not awaited.
const ATTEMPT_TIMEOUT_MS = 2_000;
// Auth0 validates the OIDC discovery URL synchronously at create time (an outbound fetch on its
// side), and a token refresh can precede the write — so on a slow/loaded CI tenant the redirect can
// land past 20s. 30s matches the toast/poll budgets; errors still surface at once via the toast.
const CREATE_TIMEOUT_MS = 30_000;
// The My Org API rate-limits CORS preflights (2 at once, about 1 more a second). A blocked one fails
// the create before the POST is sent, so submitting again is safe. Remove once the FT tenant's limit
// is raised.
const BLOCKED_CREATE_RETRIES = 2;
const NETWORK_ERROR = t('common.error.network');
// Upper bound on guided pages, so a flow that never reaches the wanted button fails instead of looping.
const MAX_GUIDED_PAGES = 15;
const GUIDED = 'idp_management.sso_guided_setup';

type GuidedPrimaryLabel = 'next' | 'create_provider' | 'done';

export class SsoProviderCreatePage {
  readonly root: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('main');
  }

  async goto(routePath: string): Promise<void> {
    await this.page.goto(routePath);
  }

  // Strategy button names are hardcoded in the component (no translation key).
  get oidcStrategyButton(): Locator {
    return this.root.getByRole('button', { name: /Custom OIDC/i });
  }

  get oktaStrategyButton(): Locator {
    return this.root.getByRole('button', { name: /Okta/i });
  }

  get samlpStrategyButton(): Locator {
    return this.root.getByRole('button', { name: /Custom SAML/i });
  }

  get pingFederateStrategyButton(): Locator {
    return this.root.getByRole('button', { name: /PingFederate/i });
  }

  get adfsStrategyButton(): Locator {
    return this.root.getByRole('button', { name: /ADFS/i });
  }

  // samlp and adfs share the option label, so either strategy's key finds it.
  metadataFileOption(strategy: 'samlp' | 'adfs'): Locator {
    return this.root.getByRole('radio', {
      name: t(
        `idp_management.create_sso_provider.provider_configure.fields.${strategy}.meta_data_source.options.meta_data_file.label`,
      ),
    });
  }

  // samlp and pingfederate both label their sign-in URL "Single Sign-On Login URL".
  get signInUrlInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.samlp.single_sign_on_login_url.label',
      ),
    });
  }

  // The form-control id sits on the hidden <input type=file>, so the label resolves to it.
  get signingCertFileInput(): Locator {
    return this.root.getByLabel(
      t('idp_management.create_sso_provider.provider_configure.fields.samlp.cert.label'),
    );
  }

  get federationMetadataFileInput(): Locator {
    return this.root.getByLabel(
      t(
        'idp_management.create_sso_provider.provider_configure.fields.adfs.federation_metadata_file.label',
      ),
    );
  }

  get oktaDomainInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t('idp_management.create_sso_provider.provider_configure.fields.okta.domain.label'),
    });
  }

  get nameInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t('idp_management.create_sso_provider.provider_details.fields.name.label'),
      exact: true,
    });
  }

  get displayNameInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t('idp_management.create_sso_provider.provider_details.fields.display_name.label'),
    });
  }

  // Labelled "(Optional)" because the FT tenant's connection profile uses `optional` verification.
  get domainsInput(): Locator {
    return this.root.getByLabel(
      t('idp_management.create_sso_provider.provider_details.fields.domains.label_optional'),
      { exact: true },
    );
  }

  get nextButton(): Locator {
    return this.root.getByRole('button', {
      name: t('idp_management.create_sso_provider.nextButtonLabel'),
    });
  }

  get discoveryUrlInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.oidc.discovery_url.label',
      ),
    });
  }

  get clientIdInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t('idp_management.create_sso_provider.provider_configure.fields.oidc.client_id.label'),
    });
  }

  get frontChannelOption(): Locator {
    return this.root.getByRole('radio', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.oidc.type.options.front_channel.label',
      ),
    });
  }

  get clientSecretInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.oidc.client_secret.label',
      ),
    });
  }

  get createProviderButton(): Locator {
    return this.root.getByRole('button', {
      name: t('idp_management.create_sso_provider.completeButtonLabel'),
    });
  }

  // Inline react-hook-form messages, collected only to explain a stuck step.
  private async validationMessages(): Promise<string[]> {
    return this.root.locator('p[data-slot="form-message"]').allInnerTexts();
  }

  // Clicks `advance` until `nextStepField` is on screen, re-clicking only while the current step is still displayed.
  private async advanceStep(advance: Locator, nextStepField: Locator, step: string): Promise<void> {
    await expect(advance).toBeVisible();
    await advance.click();

    try {
      await expect(async () => {
        if (await nextStepField.isVisible()) return;
        if (await advance.isVisible()) {
          await advance.click({ timeout: ATTEMPT_TIMEOUT_MS });
        }
        await expect(nextStepField).toBeVisible({ timeout: ATTEMPT_TIMEOUT_MS });
      }).toPass({ timeout: STEP_TIMEOUT_MS });
    } catch (error) {
      const messages = await this.validationMessages();
      throw new Error(
        `SSO create wizard never advanced to ${step}` +
          (messages.length > 0 ? `; form validation says: ${messages.join(' | ')}` : '') +
          `\n${String(error)}`,
      );
    }
  }

  async selectOidcStrategy(): Promise<void> {
    // The strategy grid renders a spinner until the strategy list resolves.
    await expect(this.oidcStrategyButton).toBeVisible({ timeout: STEP_TIMEOUT_MS });
    await this.advanceStep(this.oidcStrategyButton, this.nameInput, 'the provider details step');
  }

  async fillProviderDetails(
    input: { name: string; displayName: string; domains?: string[] },
    nextStepField: Locator = this.discoveryUrlInput,
  ): Promise<void> {
    await this.nameInput.fill(input.name);
    await this.displayNameInput.fill(input.displayName);
    if (input.domains?.length) {
      // The options render as buttons in a popover outside the form.
      await this.domainsInput.click();
      for (const domain of input.domains) {
        await this.page.getByRole('button', { name: domain, exact: true }).click();
      }
      await this.page.keyboard.press('Escape');
    }
    // Read both values back, because a re-render can quietly wipe the form and the only clue later
    // is a "field is required" error on a field we know we filled.
    await expect(this.nameInput).toHaveValue(input.name);
    await expect(this.displayNameInput).toHaveValue(input.displayName);
    await this.advanceStep(this.nextButton, nextStepField, 'the configuration step');
  }

  async fillOidcConfiguration(input: {
    discoveryUrl: string;
    clientId: string;
    clientSecret: string;
    frontChannel?: boolean;
  }): Promise<void> {
    await this.discoveryUrlInput.fill(input.discoveryUrl);
    await this.clientIdInput.fill(input.clientId);
    if (input.frontChannel) {
      // Front channel has no client secret field.
      await this.frontChannelOption.check();
      await expect(this.clientSecretInput).toBeHidden();
    } else {
      await this.clientSecretInput.fill(input.clientSecret);
    }
  }

  // Submits and waits for the redirect; surfaces any error toast immediately so failures don't look like timeouts.
  async submitCreate(): Promise<void> {
    const errorToast = this.page.locator('[data-sonner-toast][data-type="error"]');
    const networkErrorToast = errorToast.filter({ hasText: NETWORK_ERROR });

    for (let attempt = 0; ; attempt += 1) {
      // An open toast with the same text would hide this submit's failure, so let it close first.
      // Hovering a toast pauses its timer, so move the mouse away.
      if ((await networkErrorToast.count()) > 0) {
        await this.page.mouse.move(0, 0);
        await expect(networkErrorToast).toHaveCount(0, { timeout: 10_000 });
      }
      await expect(this.createProviderButton).toBeEnabled();

      // An error toast from earlier in the wizard is not this submit's failure, so ignore those.
      const preexistingErrors = await errorToast.allInnerTexts();

      await this.createProviderButton.click();

      const newErrors = async () =>
        (await errorToast.allInnerTexts()).filter((text) => !preexistingErrors.includes(text));
      const status = async () => {
        if (new URL(this.page.url()).pathname.endsWith('/sso-providers')) return 'done';
        return (await newErrors()).length > 0 ? 'error' : 'waiting';
      };

      let outcome: string | undefined;
      try {
        await expect
          .poll(async () => (outcome = await status()), {
            timeout: CREATE_TIMEOUT_MS,
            intervals: [200],
          })
          .not.toBe('waiting');
      } catch {
        const messages = await this.validationMessages();
        throw new Error(
          'SSO provider create did not navigate to the providers list' +
            (messages.length > 0 ? `; form validation says: ${messages.join(' | ')}` : ''),
        );
      }

      if (outcome === 'done') return;

      const errors = await newErrors();
      const blocked = errors.length > 0 && errors.every((text) => text.includes(NETWORK_ERROR));
      if (!blocked || attempt >= BLOCKED_CREATE_RETRIES) {
        throw new Error(`SSO provider create failed: ${errors.join(' | ')}`);
      }
    }
  }

  // discoveryUrl defaults to this tenant's own .well-known/openid-configuration —
  // Auth0 validates it synchronously at create time, must be a real OIDC document.
  async createOidcProvider(input: {
    name: string;
    displayName: string;
    clientId?: string;
    clientSecret?: string;
    discoveryUrl?: string;
    frontChannel?: boolean;
    domains?: string[];
  }): Promise<void> {
    await this.selectOidcStrategy();
    await this.fillProviderDetails({
      name: input.name,
      displayName: input.displayName,
      domains: input.domains,
    });
    await this.fillOidcConfiguration({
      discoveryUrl:
        input.discoveryUrl ?? `https://${env.FT_AUTH0_DOMAIN}/.well-known/openid-configuration`,
      clientId: input.clientId ?? 'ft-test-client-id',
      clientSecret: input.clientSecret ?? 'ft-test-client-secret',
      frontChannel: input.frontChannel,
    });
    await this.submitCreate();
  }

  get guidedSetupButton(): Locator {
    return this.root.getByRole('button', {
      name: t('idp_management.create_sso_provider.provider_configure.guided_setup_button_text'),
    });
  }

  get guidedStepperNav(): Locator {
    return this.root.getByRole('navigation', { name: t(`${GUIDED}.stepper_label`) });
  }

  get guidedPageTitle(): Locator {
    return this.root.locator('[data-slot="sso-guided-setup-page-title"]');
  }

  guidedPrimaryButton(label: GuidedPrimaryLabel): Locator {
    return this.root.getByRole('button', { name: t(`${GUIDED}.${label}`), exact: true });
  }

  get guidedCreateDialog(): Locator {
    return this.page.getByRole('dialog', { name: t(`${GUIDED}.create_modal.title`) });
  }

  async startGuidedSetup(): Promise<void> {
    await expect(this.guidedSetupButton).toBeEnabled({ timeout: STEP_TIMEOUT_MS });
    await this.guidedSetupButton.click();
    await expect(this.guidedStepperNav).toBeVisible({ timeout: STEP_TIMEOUT_MS });
  }

  // Clicks Next page by page, waiting for the title to change each time, until `target` shows.
  async guidedNextUntil(target: Exclude<GuidedPrimaryLabel, 'next'>): Promise<string[]> {
    const visited: string[] = [];
    for (let page = 0; page < MAX_GUIDED_PAGES; page += 1) {
      const title = await this.guidedPageTitle.innerText();
      visited.push(title);
      if (await this.guidedPrimaryButton(target).isVisible()) return visited;

      const next = this.guidedPrimaryButton('next');
      await expect(next).toBeEnabled({ timeout: STEP_TIMEOUT_MS });
      await next.click();
      await expect(this.guidedPageTitle).not.toHaveText(title, { timeout: STEP_TIMEOUT_MS });
    }
    throw new Error(
      `Guided setup never showed "${t(`${GUIDED}.${target}`)}"; pages: ${visited.join(' > ')}`,
    );
  }

  // Create Provider opens a confirm modal; Proceed fires the real create from inside the guided flow.
  async confirmGuidedCreate(): Promise<void> {
    await this.guidedPrimaryButton('create_provider').click();
    await expect(this.guidedCreateDialog).toBeVisible();
    await this.guidedCreateDialog
      .getByRole('button', { name: t(`${GUIDED}.create_modal.proceed`) })
      .click();
    await expect(this.guidedCreateDialog).toBeHidden({ timeout: CREATE_TIMEOUT_MS });
  }

  async selectOktaStrategy(): Promise<void> {
    await this.selectStrategy(this.oktaStrategyButton);
  }

  private async selectStrategy(button: Locator): Promise<void> {
    await expect(button).toBeVisible({ timeout: STEP_TIMEOUT_MS });
    await this.advanceStep(button, this.nameInput, 'the provider details step');
  }

  async createSamlpProvider(input: {
    name: string;
    displayName: string;
    signInEndpoint: string;
    certPath: string;
  }): Promise<void> {
    await this.selectStrategy(this.samlpStrategyButton);
    const fileOption = this.metadataFileOption('samlp');
    await this.fillProviderDetails(
      { name: input.name, displayName: input.displayName },
      fileOption,
    );
    await fileOption.check();
    await this.signInUrlInput.fill(input.signInEndpoint);
    await this.signingCertFileInput.setInputFiles(input.certPath);
    await this.submitCreate();
  }

  async createPingFederateProvider(input: {
    name: string;
    displayName: string;
    baseUrl: string;
    certPath: string;
  }): Promise<void> {
    await this.selectStrategy(this.pingFederateStrategyButton);
    await this.fillProviderDetails(
      { name: input.name, displayName: input.displayName },
      this.signInUrlInput,
    );
    await this.signInUrlInput.fill(input.baseUrl);
    await this.signingCertFileInput.setInputFiles(input.certPath);
    await this.submitCreate();
  }

  async createAdfsProvider(input: {
    name: string;
    displayName: string;
    metadataPath: string;
  }): Promise<void> {
    await this.selectStrategy(this.adfsStrategyButton);
    const fileOption = this.metadataFileOption('adfs');
    await this.fillProviderDetails(
      { name: input.name, displayName: input.displayName },
      fileOption,
    );
    await fileOption.check();
    await this.federationMetadataFileInput.setInputFiles(input.metadataPath);
    await this.submitCreate();
  }

  async createOktaProvider(input: {
    name: string;
    displayName: string;
    domain: string;
    clientId: string;
    clientSecret: string;
  }): Promise<void> {
    await expect(this.oktaStrategyButton).toBeVisible({ timeout: STEP_TIMEOUT_MS });
    await this.advanceStep(this.oktaStrategyButton, this.nameInput, 'the provider details step');
    await this.fillProviderDetails(
      { name: input.name, displayName: input.displayName },
      this.oktaDomainInput,
    );
    await this.oktaDomainInput.fill(input.domain);
    await this.clientIdInput.fill(input.clientId);
    await this.clientSecretInput.fill(input.clientSecret);
    await this.submitCreate();
  }

  // Backed by the FT Okta app, so a real Okta sign-in works through the provider.
  async createOktaBackedProvider(
    strategy: 'oidc' | 'okta',
    input: { name: string; displayName: string },
  ): Promise<void> {
    const credentials = {
      clientId: env.FT_OKTA_CLIENT_ID,
      clientSecret: env.FT_OKTA_CLIENT_SECRET,
    };
    if (strategy === 'oidc') {
      await this.createOidcProvider({
        ...input,
        ...credentials,
        discoveryUrl: `https://${env.FT_OKTA_DOMAIN}/.well-known/openid-configuration`,
      });
    } else {
      await this.createOktaProvider({ ...input, ...credentials, domain: env.FT_OKTA_DOMAIN });
    }
  }
}
