import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Page } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { env } from '../env';
import { expect, test } from '../fixtures/domain.fixture';
import { t } from '../lib/i18n';
import {
  deleteSsoProvider,
  findSsoConnectionIdByProviderName,
  getConnection,
  getConnectionDomainAliases,
  listConnections,
} from '../lib/management-api';
import { POLL_TIMEOUT_MS, pollRead } from '../lib/poll';
import { watchToasts } from '../lib/toast';
import { SsoProviderCreatePage } from '../pages/sso-provider-create.page';
import { SsoProviderEditPage } from '../pages/sso-provider-edit.page';

const createRoute = reactSpaNpmApp.routes.ssoProviderCreate;

const guidedStrategies = [
  {
    strategy: 'oidc',
    select: (create: SsoProviderCreatePage) => create.selectOidcStrategy(),
    firstConfigureField: (create: SsoProviderCreatePage) => create.discoveryUrlInput,
    fillConfigure: (create: SsoProviderCreatePage) =>
      create.fillOidcConfiguration({
        discoveryUrl: `https://${env.FT_AUTH0_DOMAIN}/.well-known/openid-configuration`,
        clientId: 'ft-test-client-id',
        clientSecret: 'ft-test-client-secret',
      }),
    storedOptions: { client_id: 'ft-test-client-id' },
  },
  {
    strategy: 'okta',
    select: (create: SsoProviderCreatePage) => create.selectOktaStrategy(),
    firstConfigureField: (create: SsoProviderCreatePage) => create.oktaDomainInput,
    fillConfigure: async (create: SsoProviderCreatePage) => {
      await create.oktaDomainInput.fill(env.FT_OKTA_DOMAIN);
      await create.clientIdInput.fill(env.FT_OKTA_CLIENT_ID);
      await create.clientSecretInput.fill(env.FT_OKTA_CLIENT_SECRET);
    },
    storedOptions: { domain: env.FT_OKTA_DOMAIN, client_id: env.FT_OKTA_CLIENT_ID },
  },
] as const;

for (const {
  strategy,
  select,
  firstConfigureField,
  fillConfigure,
  storedOptions,
} of guidedStrategies) {
  test.describe(`Guided setup create (${strategy})`, () => {
    const names: string[] = [];

    test.afterAll(async () => {
      const connections = await listConnections();
      await Promise.all(
        connections
          .filter((connection) => names.some((name) => connection.name.endsWith(`-${name}`)))
          .map((connection) => deleteSsoProvider(connection.id).catch(() => undefined)),
      );
    });

    test('creates the provider at the create step of guided setup, and lands on its edit page after Done', async ({
      page,
    }) => {
      // Walks every guided setup step (up to 20s each) and creates the provider mid-flow, so the
      // worst case is more than the default allows.
      test.setTimeout(180_000);
      const stamp = Date.now();
      const name = `e2e-guided-${strategy}-${stamp}`;
      const displayName = `FT Guided ${strategy} ${stamp}`;
      names.push(name);

      const create = new SsoProviderCreatePage(page);
      await create.goto(createRoute);
      await select(create);
      await create.fillProviderDetails({ name, displayName }, firstConfigureField(create));
      await fillConfigure(create);

      await create.startGuidedSetup();
      await create.guidedNextUntil('create_provider');
      await create.confirmGuidedCreate();

      // The provider must exist before the flow is finished, not only after Done.
      const connectionId = await findSsoConnectionIdByProviderName(name);

      await create.guidedNextUntil('done');

      const toasts = await watchToasts(page);
      await create.guidedPrimaryButton('done').click();
      await toasts.expectSuccess(
        t('idp_management.create_sso_provider.notifications.provider_create_success', {
          providerName: name,
        }),
      );
      await expect(page).toHaveURL(
        new RegExp(`${reactSpaNpmApp.routes.ssoProviderEdit(connectionId)}$`),
      );

      const connection = await getConnection(connectionId);
      expect(connection.strategy).toBe(strategy);
      expect(connection.display_name).toBe(displayName);
      expect(connection.options).toMatchObject(storedOptions);
      const sameName = (await listConnections()).filter((c) => c.name.endsWith(`-${name}`));
      expect(sameName).toHaveLength(1);
    });
  });
}

const assetsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/assets');
const certPath = path.join(assetsDir, 'ft-idp-signing.pem');
const metadataPath = path.join(assetsDir, 'FederationMetadata.xml');
const idpUrl = 'https://ft-e2e-idp.example.com/sso';
// FederationMetadata.xml's PassiveRequestorEndpoint, which Auth0 should read out of the upload.
const adfsSignInUrl = 'https://ft-e2e-adfs.example.com/adfs/ls/';
// Auth0 derives thumbprints from the uploaded cert, so a match proves the file itself was parsed.
const certThumbprint = new crypto.X509Certificate(fs.readFileSync(certPath)).fingerprint
  .replaceAll(':', '')
  .toLowerCase();

interface StrategyCase {
  strategy: 'samlp' | 'pingfederate' | 'adfs';
  create: (page: SsoProviderCreatePage, name: string) => Promise<void>;
  storedOptions: Record<string, string>;
}

const samlFamilyCases: StrategyCase[] = [
  {
    strategy: 'samlp',
    create: (create, name) =>
      create.createSamlpProvider({
        name,
        displayName: name,
        signInEndpoint: idpUrl,
        certPath,
      }),
    storedOptions: { signInEndpoint: idpUrl },
  },
  {
    strategy: 'pingfederate',
    create: (create, name) =>
      create.createPingFederateProvider({ name, displayName: name, baseUrl: idpUrl, certPath }),
    storedOptions: { pingFederateBaseUrl: idpUrl },
  },
  {
    strategy: 'adfs',
    create: (create, name) => create.createAdfsProvider({ name, displayName: name, metadataPath }),
    storedOptions: { signInEndpoint: adfsSignInUrl },
  },
];

async function createThroughWizard(page: Page, testCase: StrategyCase): Promise<string> {
  const name = `e2e-${testCase.strategy}-${Date.now()}`;
  const create = new SsoProviderCreatePage(page);
  await create.goto(createRoute);
  await testCase.create(create, name);
  return findSsoConnectionIdByProviderName(name);
}

for (const testCase of samlFamilyCases) {
  test.describe(`Create SAML-family provider (${testCase.strategy})`, () => {
    test.describe.configure({ mode: 'serial' });

    let connectionId: string | undefined;

    test.afterAll(async () => {
      if (connectionId) await deleteSsoProvider(connectionId).catch(() => undefined);
    });

    test("creates the provider from an uploaded cert or metadata file and stores the endpoint and the cert's thumbprint", async ({
      page,
    }) => {
      connectionId = await createThroughWizard(page, testCase);

      const connection = await getConnection(connectionId);
      expect(connection.strategy).toBe(testCase.strategy);
      expect(connection.options).toMatchObject(testCase.storedOptions);
      expect(connection.options?.thumbprints).toContain(certThumbprint);
    });

    if (testCase.strategy === 'samlp') {
      // [TODO] UIC-2148 (https://auth0team.atlassian.net/browse/UIC-2148): the page builds SP
      // values from the bare provider name instead of the registered con-org-<orgId>-<name>, so
      // the URL 404s. Revisit once that's fixed.
      test.fixme('the SP metadata URL shown on the edit page resolves', async ({ page }) => {
        const edit = new SsoProviderEditPage(page);
        await edit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId!));

        const shownEntityId = await edit.spIssuerUrnInput.inputValue();
        const metadataUrl = new URL(await edit.spMetadataUrlInput.inputValue());
        expect(`${metadataUrl.origin}${metadataUrl.pathname}`).toBe(
          `https://${env.FT_AUTH0_DOMAIN}/samlp/metadata`,
        );

        const response = await fetch(metadataUrl);
        expect(response.status).toBe(200);
        const xml = await response.text();
        expect(xml.match(/entityID="([^"]+)"/)?.[1]).toBe(shownEntityId);
      });
    }
  });
}

test.describe('Create provider with a domain', () => {
  test('assigns a domain picked while creating the provider', async ({ page, verifiedDomain }) => {
    const domainName = verifiedDomain.domain;
    const name = `e2e-create-domain-${Date.now()}`;
    const create = new SsoProviderCreatePage(page);

    await create.goto(createRoute);
    await create.createOidcProvider({
      name,
      displayName: `FT Create Domain ${name}`,
      domains: [domainName],
    });
    const connectionId = await findSsoConnectionIdByProviderName(name);

    try {
      await expect
        .poll(
          pollRead(() => getConnectionDomainAliases(connectionId), undefined),
          { timeout: POLL_TIMEOUT_MS },
        )
        .toEqual([domainName]);

      const providerEdit = new SsoProviderEditPage(page);
      await providerEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));
      await providerEdit.domainsTab.click();
      await expect(providerEdit.providerDomainRow(domainName)).toBeVisible();
    } finally {
      await deleteSsoProvider(connectionId).catch(() => undefined);
    }
  });
});
