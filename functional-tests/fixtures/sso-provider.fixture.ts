import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { deleteSsoProvider, findSsoConnectionIdByProviderName } from '../lib/management-api';
import { SsoProviderCreatePage } from '../pages/sso-provider-create.page';

import { test as authTest } from './auth.fixture';

export interface WizardProvider {
  connectionId: string;
  name: string;
  displayName: string;
}

// Created through the wizard because providers made outside it are hidden from the org's lists.
export const test = authTest.extend<{ wizardProvider: WizardProvider }>({
  wizardProvider: async ({ page }, provide) => {
    const stamp = Date.now();
    const name = `e2e-wizard-${stamp}`;
    const displayName = `FT Wizard Provider ${stamp}`;

    const create = new SsoProviderCreatePage(page);
    await create.goto(reactSpaNpmApp.routes.ssoProviderCreate);
    await create.createOidcProvider({ name, displayName });
    const connectionId = await findSsoConnectionIdByProviderName(name);

    try {
      await provide({ connectionId, name, displayName });
    } finally {
      await deleteSsoProvider(connectionId).catch(() => undefined);
    }
  },
});

export { expect } from './auth.fixture';
