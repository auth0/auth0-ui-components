# AGENTS.md

**Library:** `@auth0/universal-components-core` + `@auth0/universal-components-react`  
**Purpose:** Reusable UI components for Auth0 integrations (MFA, Organization Management, SSO, Domain Management)  
**Runtime:** Node 18+, ESM, TypeScript, React 16.11+/17/18/19

---

## Quick Commands

| Task                     | Command                  |
| ------------------------ | ------------------------ |
| Install                  | `pnpm install`           |
| Build all                | `pnpm build`             |
| Build docs               | `pnpm build:docs`        |
| Generate shadcn registry | `pnpm registry:generate` |
| Test all                 | `pnpm test`              |
| Test core only           | `pnpm test:core`         |
| Test react only          | `pnpm test:react`        |
| Test watch mode          | `pnpm test:watch`        |
| Lint                     | `pnpm lint`              |
| Lint + fix               | `pnpm lint:fix`          |
| Format                   | `pnpm format`            |
| Format check             | `pnpm format:check`      |
| Dev docs site            | `pnpm dev:docs`          |
| Conventional commit      | `pnpm commit`            |
| Generate changelog       | `pnpm changelog`         |

---

## Package Exports

### `@auth0/universal-components-core`

| Export    | Contents                                                                        |
| --------- | ------------------------------------------------------------------------------- |
| Default   | `createCoreClient`, i18n services, API services, schemas, theme utilities       |
| Types     | `CoreClientInterface`, `AuthDetails`, `SessionData`, `Authenticator`, `MFAType` |
| Services  | `myAccountApiClient`, `myOrganizationApiClient`                                 |
| Constants | `FACTOR_TYPE_*` (MFA factor constants)                                          |

### `@auth0/universal-components-react`

| Import Path                                | Contents                                 |
| ------------------------------------------ | ---------------------------------------- |
| `@auth0/universal-components-react/spa`    | SPA mode: `Auth0ComponentProvider`       |
| `@auth0/universal-components-react/rwa`    | RWA/Proxy mode: `Auth0ComponentProvider` |
| `@auth0/universal-components-react`        | components, hooks, types                 |
| `@auth0/universal-components-react/styles` | CSS stylesheet (`dist/styles.css`)       |

### Available Components and Hooks

For the full list of available exports, see:

- **Components:** [`packages/react/src/components/index.ts`](packages/react/src/components/index.ts)
- **Hooks:** [`packages/react/src/hooks/index.ts`](packages/react/src/hooks/index.ts)

---

## Architecture

```
auth0-ui-components/
├── packages/
│   ├── core/                        # @auth0/universal-components-core
│   │   └── src/
│   │       ├── api/                 # API utilities
│   │       │   └── __tests__/
│   │       ├── auth/                # CoreClient, TokenManager, auth types
│   │       │   ├── __mocks__/
│   │       │   └── __tests__/
│   │       ├── i18n/                # Internationalization service + translations
│   │       │   ├── __mocks__/
│   │       │   ├── custom-messages/ # Custom message type definitions
│   │       │   │   ├── my-account/mfa/
│   │       │   │   └── my-organization/
│   │       │   │       ├── domain-management/
│   │       │   │       ├── idp-management/
│   │       │   │       │   ├── sso-domain/
│   │       │   │       │   ├── sso-provider/
│   │       │   │       │   └── sso-provisioning/
│   │       │   │       └── organization-management/
│   │       │   └── translations/    # Base translations (en-US, ja)
│   │       ├── schemas/             # Zod validation schemas
│   │       │   ├── common/
│   │       │   ├── my-account/mfa/
│   │       │   └── my-organization/
│   │       │       ├── domain-management/
│   │       │       ├── idp-management/
│   │       │       │   ├── sso-provider/
│   │       │       │   └── sso-provisioning/
│   │       │       └── organization-management/
│   │       ├── services/            # API service layer
│   │       │   ├── mfa-step-up/     # MFA step-up service
│   │       │   ├── my-account/      # MFA management APIs
│   │       │   │   └── mfa/
│   │       │   └── my-organization/ # Org, SSO, Domain APIs
│   │       │       ├── config/
│   │       │       ├── domain-management/
│   │       │       ├── idp-management/
│   │       │       │   ├── sso-provider/
│   │       │       │   └── sso-provisioning/
│   │       │       └── organization-management/
│   │       ├── theme/               # Theme utilities
│   │       ├── styles/themes/       # Theme CSS variables
│   │       ├── assets/icons/        # SVG icons
│   │       └── internals/           # Internal test utilities
│   │
│   └── react/                       # @auth0/universal-components-react
│       └── src/
│           ├── spa.ts               # SPA entry point
│           ├── rwa.ts               # RWA/Proxy entry point
│           ├── index.ts             # Unified exports (components, hooks, types)
│           ├── providers/           # Auth0ComponentProvider (SPA + Proxy)
│           │   └── __tests__/
│           ├── components/          # UI & feature components
│           │   ├── ui/              # Base components (button, dialog, form, etc.)
│           │   └── auth0/           # Auth0-specific components
│           │       ├── shared/      # Shared components (gate-keeper, mfa-step-up)
│           │       │   └── gate-keeper/
│           │       │       └── mfa-step-up/
│           │       ├── my-account/  # MFA management components
│           │       │   └── shared/mfa/
│           │       └── my-organization/  # Organization management components
│           │           └── shared/
│           │               ├── domain-management/
│           │               │   ├── domain-configure/
│           │               │   ├── domain-create/
│           │               │   ├── domain-delete/
│           │               │   ├── domain-table/
│           │               │   └── domain-verify/
│           │               ├── idp-management/
│           │               │   ├── sso-provider-create/
│           │               │   │   └── provider-configure/
│           │               │   ├── sso-provider-delete/
│           │               │   ├── sso-provider-edit/
│           │               │   │   └── sso-provisioning/
│           │               │   │       ├── sso-provisioning-create-token/
│           │               │   │       └── sso-provisioning-delete-token/
│           │               │   ├── sso-provider-remove/
│           │               │   └── sso-provider-table/
│           │               └── organization-management/
│           ├── hooks/               # React hooks
│           │   ├── shared/          # Core hooks (useCoreClient, useTranslator, useTheme)
│           │   ├── my-account/      # MFA-related hooks
│           │   └── my-organization/ # Organization-related hooks
│           │       └── shared/
│           │           └── services/ # Internal service hooks (not exported)
│           ├── types/               # TypeScript type definitions
│           │   ├── my-account/mfa/
│           │   └── my-organization/
│           │       ├── config/
│           │       ├── domain-management/
│           │       ├── idp-management/
│           │       │   ├── sso-domain/
│           │       │   ├── sso-provider/
│           │       │   └── sso-provisioning/
│           │       └── organization-management/
│           ├── internals/           # Internal test utilities & mocks
│           │   └── __mocks__/
│           ├── tests/utils/         # Additional test utilities
│           │   └── __mocks__/
│           ├── styles/              # Tailwind CSS
│           ├── lib/                 # Utility functions
│           └── assets/              # Static assets
│
├── examples/
│   ├── react-spa-npm/               # React SPA using npm package
│   ├── react-spa-shadcn/            # React SPA using shadcn registry
│   ├── next-rwa/                    # Next.js with proxy auth
│   └── scripts/                     # Example setup scripts
│
├── docs-site/                       # Documentation site (Vite + React)
│   ├── src/                         # Source files
│   └── public/                      # Static assets
│
├── docs-api/                        # API documentation (TypeDoc output)
│
└── .github/
    ├── workflows/                   # CI/CD workflows
    ├── skills/                      # AI agent skills
    │   ├── vercel-react-best-practices/
    │   └── web-design-guidelines/
    └── PULL_REQUEST_TEMPLATE.md
```

---

## Data Flows

Legend: `→` flow, `↔` bidirectional, `[]` storage, `{}` transform

| Flow        | Path                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| SPA Init    | `Auth0Provider`→`Auth0ComponentProvider`→`useCoreClientInitialization`→{createCoreClient}→[CoreClientContext] |
| RWA Init    | `Auth0ComponentProvider`→{authProxyUrl}→`useCoreClientInitialization`→{createCoreClient}→[CoreClientContext]  |
| API Call    | Block→Hook→`useCoreClient`→`myAccountApiClient`/`myOrganizationApiClient`→Auth0 SDK→Auth0 API                 |
| Token (SPA) | `getAccessTokenSilently`→{cache/refresh}→token→API header                                                     |
| Token (RWA) | Request→`authProxyUrl`→{scope header}→proxy→Auth0→response                                                    |
| Translation | `useTranslator(namespace, customMessages)`→{merge}→`t(key, params)`                                           |
| Scopes      | Block→`withServices` HOC→`useScopeManager`→`registerScopes`→`ensureScopes`→Component render                   |

---

## Key Patterns

### Provider Pattern

```tsx
// SPA Mode (uses @auth0/auth0-react)
import { Auth0ComponentProvider } from '@auth0/universal-components-react/spa';

<Auth0Provider domain={domain} clientId={clientId}>
  <Auth0ComponentProvider
    authDetails={{ domain }}
    i18n={{ currentLanguage: 'en-US' }}
    themeSettings={{ mode: 'dark', theme: 'rounded' }}
    toastSettings={{ provider: 'sonner' }}
  >
    <App />
  </Auth0ComponentProvider>
</Auth0Provider>;

// RWA/Proxy Mode (Next.js, server-side auth)
import { Auth0ComponentProvider } from '@auth0/universal-components-react/rwa';

<Auth0ComponentProvider
  authDetails={{ authProxyUrl: '/api/auth', domain: 'your-tenant.auth0.com' }}
  i18n={{ currentLanguage: 'en-US' }}
>
  <App />
</Auth0ComponentProvider>;
```

### CoreClient

Central service interface created via `createCoreClient()`:

| Property/Method                  | Purpose                      |
| -------------------------------- | ---------------------------- |
| `i18nService`                    | Translation management       |
| `myAccountApiClient`             | MFA, user profile operations |
| `myOrganizationApiClient`        | Org, SSO, domain operations  |
| `getToken(scope, audience)`      | Token retrieval              |
| `ensureScopes(scopes, audience)` | Scope authorization          |
| `isProxyMode()`                  | Check if using auth proxy    |

### HOC Pattern (withServices)

Blocks use `withMyOrganizationService()` or `withMyAccountService()` to:

1. Register required OAuth scopes via `useScopeManager`
2. Wait for scope authorization before rendering
3. Show loading state during scope acquisition

```tsx
// Internal usage
export const OrganizationDetailsEdit = withMyOrganizationService(
  OrganizationDetailsEditComponent,
  MY_ORGANIZATION_DETAILS_EDIT_SCOPES,
);
```

### Hook Architecture (Service & Logic Separation)

Hooks follow a **two-layer architecture** where only the public hook is exported. This balances ease of use with internal modularity.

**Decision:** [RAPID: Hook Architecture Service & Logic Separation](https://oktainc.atlassian.net/wiki/spaces/UCT/pages/806322220)

#### Directory Structure

```
hooks/my-organization/
├── shared/
│   └── services/                    # Internal service hooks (not exported)
│       └── use-{feature}-service.ts
├── use-{feature}.ts                 # Public hook (exported)
└── __tests__/
```

#### Layer Responsibilities

| Layer            | Location                                   | Responsibility                                                                     |
| ---------------- | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| **Service Hook** | `shared/services/use-{feature}-service.ts` | TanStack Query queries/mutations, API calls, cache management                      |
| **Public Hook**  | `use-{feature}.ts`                         | UI state (modals, selections), event handlers, toast notifications, error handling |

#### Service Hook (Internal)

```tsx
// hooks/my-organization/shared/services/use-domain-table-service.ts
// @internal — not exported

function useDomainTableService(options) {
  const { coreClient } = useCoreClient();
  const queryClient = useQueryClient();

  const domainsQuery = useQuery({ ... });
  const createMutation = useMutation({ ... });

  return { domains: domainsQuery.data, createDomain, deleteDomain, ... };
}
```

#### Public Hook (Exported)

```tsx
// hooks/my-organization/use-domain-table.ts
// Exported to consumers

export function useDomainTable(options) {
  // Service hook handles all data operations
  const service = useDomainTableService(options);

  // UI state managed here
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState(null);

  // Event handlers with toast notifications
  const handleDelete = useCallback(async (domain) => {
    await service.deleteDomain(domain);
    showToast({ type: 'success', message: t('delete_success') });
    setShowDeleteModal(false);
  }, [service]);

  return { ...service, showDeleteModal, handleDelete, ... };
}
```

#### Consumer Usage

```tsx
// Simple single-hook API for consumers
const { domains, isLoading, handleCreate, handleDelete } = useDomainTable({
  createAction,
  deleteAction,
});
```

#### Key Principles

1. **Single Public Hook:** Consumers interact with exactly one hook per feature
2. **Internal Separation:** Service hooks handle data; public hooks handle UI orchestration
3. **Dependency Ownership:** Each hook resolves its own dependencies (no prop drilling)
4. **Testability:** Service and logic layers can be unit-tested independently

### Translation System

```tsx
const { t } = useTranslator('organization_management.organization_details_edit', customMessages);

// Usage
t('header.title', { organizationName: org.name });
```

- Base translations: `packages/core/src/i18n/translations/`
- Custom messages override via `customMessages` prop
- Custom message types: `packages/core/src/i18n/custom-messages/`
- Bundled language: `en-US`. Bundled `fr` and `ja` are deprecated and will be removed in the next major version
- Other languages: supplied by consumers through `i18n.translations` on `Auth0ComponentProvider`

### Schema Validation

All API inputs/outputs validated with Zod schemas:

```
packages/core/src/schemas/
├── common/           # Shared schemas
├── my-account/       # MFA schemas
└── my-organization/  # Org, SSO, Domain schemas
```

---

## Component Structure

### Component Locations

| Type                                 | Location                                               |
| ------------------------------------ | ------------------------------------------------------ |
| Base UI (button, dialog, form, etc.) | `packages/react/src/components/ui/`                    |
| Shared (gate-keeper, mfa-step-up)    | `packages/react/src/components/auth0/shared/`          |
| My Account (MFA)                     | `packages/react/src/components/auth0/my-account/`      |
| My Organization (SSO, domains, org)  | `packages/react/src/components/auth0/my-organization/` |

### Public Component Exports

The following components are exported from `@auth0/universal-components-react`:

| Component                 | Export Name                                              |
| ------------------------- | -------------------------------------------------------- |
| MFA Management            | `UserMFAManagement`, `UserMFAManagementView`             |
| SSO Provider Edit         | `SsoProviderEdit`, `SsoProviderEditView`                 |
| SSO Provider Create       | `SsoProviderCreate`, `SsoProviderCreateView`             |
| SSO Provider Table        | `SsoProviderTable`, `SsoProviderTableView`               |
| Domain Table              | `DomainTable`, `DomainTableView`                         |
| Organization Details Edit | `OrganizationDetailsEdit`, `OrganizationDetailsEditView` |

### Component Template

```tsx
// packages/react/src/components/auth0/my-organization/{feature}/{component}.tsx

import { getComponentStyles, REQUIRED_SCOPES } from '@auth0/universal-components-core';
import * as React from 'react';

import { SubComponent } from './shared/{feature}/sub-component';
import { Header } from '../../ui/header';
import { Spinner } from '../../ui/spinner';
import { withMyOrganizationService } from '../../../hoc/with-services';
import { useFeatureHook } from '../../../hooks/my-organization/use-feature';
import { useTheme } from '../../../hooks/shared/use-theme';
import { useTranslator } from '../../../hooks/shared/use-translator';
import type { ComponentProps } from '../../../types/my-organization/{feature}/{component}-types';

function ComponentInternal({
  schema,
  customMessages = {},
  styling = { variables: { common: {}, light: {}, dark: {} }, classes: {} },
  readOnly = false,
  ...props
}: ComponentProps): React.JSX.Element {
  const { t } = useTranslator('namespace.component', customMessages);
  const { isDarkMode } = useTheme();

  const { data, isLoading, actions } = useFeatureHook({ ...props });

  const currentStyles = React.useMemo(
    () => getComponentStyles(styling, isDarkMode),
    [styling, isDarkMode],
  );

  if (isLoading) {
    return <Spinner />;
  }

  return <div style={currentStyles.variables}>{/* Component content */}</div>;
}

export const Component = withMyOrganizationService(ComponentInternal, REQUIRED_SCOPES);
```

---

## Testing

### Test Configuration

- **Framework:** Vitest
- **Environment:** jsdom (React package)
- **Coverage threshold:** 80% (branches, functions, lines, statements)
- **Setup file:** `packages/*/vitest-setup.ts`

### Test File Conventions

| Pattern                | Purpose               |
| ---------------------- | --------------------- |
| `__tests__/*.test.ts`  | Unit tests            |
| `__tests__/*.test.tsx` | React component tests |

### Test Conventions

- Reuse utilities from `internals` when possible
- Add new mocks or update existing ones in `packages/react/src/internals/__mocks__/`
- Follow the `describe`/`it` naming convention: "when..." for conditions, action in `it`
- Use queries by priority: see [Testing Library query priority](https://testing-library.com/docs/queries/about/#priority)
- Avoid common mistakes: see [Kent C. Dodds - Common mistakes with React Testing Library](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

**Example test structure:**

```tsx
describe('isOpen', () => {
  describe('when is true', () => {
    it('should render the modal', async () => {
      renderWithProviders(<Modal {...props({ isOpen: true })} />);
      await waitForComponentToLoad();
      expect(screen.getByDisplayValue('example.auth0.com')).toBeInTheDocument();
    });
  });

  describe('when is false', () => {
    it('should not render the modal content', () => {
      renderWithProviders(<Modal {...props({ isOpen: false })} />);
      expect(screen.queryByDisplayValue('example.auth0.com')).not.toBeInTheDocument();
    });
  });
});
```

### Test Utilities

Common test utilities are available from `@auth0/universal-components-react/internals`.

See full list of exports in: `packages/react/src/internals/index.ts`

```tsx
// Most commonly used utilities
import {
  TestProvider,
  renderWithProviders,
  renderWithFormProvider,
  mockCore,
  mockCreateCoreClient,
  setupAllCommonMocks,
} from '@auth0/universal-components-react/internals';
```

### Running Tests

```bash
# All tests with coverage
pnpm test

# Specific package
pnpm test:core
pnpm test:react

# Watch mode
pnpm test:watch

# Specific test file
cd packages/react && pnpm test organization-details-edit
```

---

## Build System

### Turborepo Tasks (`turbo.json`)

| Task            | Dependencies          | Outputs       |
| --------------- | --------------------- | ------------- |
| `build`         | `^build` (deps first) | `dist/**`     |
| `dev`           | -                     | (persistent)  |
| `test:coverage` | -                     | `coverage/**` |

### tsup Configuration

**Core package:**

- Entry: `src/index.ts`
- Formats: ESM + CJS
- SVG as data URLs

**React package:**

- Entries: `spa.ts`, `rwa.ts`
- Formats: ESM + CJS
- Banner: `"use client";`
- Externals: `react`, `react-dom`, `react-hook-form`, `@auth0/auth0-react`

### Build Commands

```bash
# Build all packages
pnpm build

# Build specific package
cd packages/core && pnpm build
cd packages/react && pnpm build

# Generate shadcn registry
pnpm registry:generate
```

---

## CI/CD Workflows

### GitHub Actions (`.github/workflows/`)

| Workflow                 | Trigger                 | Purpose                           |
| ------------------------ | ----------------------- | --------------------------------- |
| `ci-cd.yml`              | PR/push to main         | Format, lint, test, build + Slack |
| `unit-test.yml`          | PR/push                 | Tests + Codecov upload            |
| `preview-deploy.yml`     | PR opened/sync          | Vercel preview deployment         |
| `production-deploy.yml`  | Push to main/production | Vercel production deployment      |
| `publish-public-npm.yml` | Manual dispatch         | npm publish with dry-run option   |
| `claude-code-review.yml` | PR comments             | AI code review                    |
| `sca_scan.yml`           | -                       | Security vulnerability scanning   |

### Releasing

Releases are published by `publish-public-npm.yml` when a version bump lands on `main`. In the version bump PR:

1. Bump the version in `packages/core/package.json` and `packages/react/package.json` (both must match), and add the `self-bump` label to the version bump PR so later changelogs leave it out.
2. Run `pnpm changelog`. It reads the merged PRs since the previous `vX.Y.Z` tag, groups them by PR title prefix (`feat`, `fix`, `perf`, `refactor`, `docs`, everything else under Other), and adds a section to `packages/core/CHANGELOG.md` and `packages/react/CHANGELOG.md`. It needs `gh auth login`.
3. Pass `--exclude <pr-number>` (repeatable) to leave a PR out, for example the PR that merges a release branch into `main`.
4. Review and commit both `CHANGELOG.md` files with the version bump.

The publish workflow fails before publishing if a package has no changelog section for the version, and uses that section as the GitHub Release notes.

If a version bump is merged without the changelog sections, the publish run fails before publishing. Merging a changelog-only fix does not retrigger auto-publish, which watches only `packages/*/package.json`, so after the fix is merged run `publish-public-npm.yml` manually with `dry_run` set to false and `npm_tag` set to `auto`, so prereleases keep their detected tag (`alpha`, `beta`, `next`) and stable releases get `latest`.

### Validation Pipeline

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm test
pnpm build
```

---

## Git Conventions

### Commit Message Format ([Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/))

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**Scopes:** `core`, `react`, `docs`, `www`, `registry`, `examples`

**Examples:**

```bash
feat(react): add tooltip to toggle action
fix(core): resolve i18n fallback issue
docs(examples): update Next.js setup guide
test(react): add MFA component tests
```

### Branch Naming

Pattern: `{type}/{description}` (e.g., `feat/UIC-531-tooltip-for-toggle-action`)

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

---

## Shadcn Registry

### Distribution

Components can be installed via shadcn CLI:

```bash
npx shadcn@latest add @auth0/react/my-organization/organization-details-edit
```

### Registry Configuration

- **Source:** `packages/react/registry.json` (generated from component source)
- **Generate command:** `pnpm registry:generate`
- **Distribution:** GitHub registry (`auth0/auth0-ui-components`)

### Adding to Registry

1. Add the component under `packages/react/src`
2. Run `pnpm registry:generate` to regenerate `packages/react/registry.json`
3. Commit the updated `registry.json`

**Important:** Do not add `index` files to `registry.json` - only add individual component files.

---

## Environment Variables

### Examples Apps

| Variable               | Purpose                        |
| ---------------------- | ------------------------------ |
| `VITE_AUTH0_DOMAIN`    | Auth0 tenant domain            |
| `VITE_AUTH0_CLIENT_ID` | Application client ID          |
| `AUTH0_SECRET`         | Session encryption (Next.js)   |
| `AUTH0_BASE_URL`       | Application base URL (Next.js) |
| `AUTH0_CLIENT_SECRET`  | Client secret (Next.js)        |

### CI/CD

| Variable                    | Purpose                 |
| --------------------------- | ----------------------- |
| `VERCEL_ORG_ID`             | Vercel organization ID  |
| `VERCEL_PROJECT_ID`         | Vercel project ID       |
| `VERCEL_TOKEN`              | Vercel deployment token |
| `CODECOV_TOKEN`             | Codecov upload token    |
| `NPM_TOKEN`                 | npm publish token       |
| `SLACK_CI_WORKFLOW_WEBHOOK` | Slack notifications     |

---

## Key Files Reference

| File                                                                                                 | Purpose                     |
| ---------------------------------------------------------------------------------------------------- | --------------------------- |
| [`packages/core/src/auth/core-client.ts`](packages/core/src/auth/core-client.ts)                     | CoreClient factory          |
| [`packages/core/src/auth/auth-types.ts`](packages/core/src/auth/auth-types.ts)                       | Auth type definitions       |
| [`packages/core/src/i18n/i18n-service.ts`](packages/core/src/i18n/i18n-service.ts)                   | i18n service implementation |
| [`packages/react/src/spa.ts`](packages/react/src/spa.ts)                                             | SPA entry point             |
| [`packages/react/src/rwa.ts`](packages/react/src/rwa.ts)                                             | RWA entry point             |
| [`packages/react/src/index.ts`](packages/react/src/index.ts)                                         | Unified exports             |
| [`packages/react/src/components/index.ts`](packages/react/src/components/index.ts)                   | Component exports           |
| [`packages/react/src/hooks/index.ts`](packages/react/src/hooks/index.ts)                             | Hook exports                |
| [`packages/react/src/providers/spa-provider.tsx`](packages/react/src/providers/spa-provider.tsx)     | SPA provider                |
| [`packages/react/src/providers/proxy-provider.tsx`](packages/react/src/providers/proxy-provider.tsx) | RWA proxy provider          |
| [`packages/react/registry.json`](packages/react/registry.json)                                       | Shadcn registry config      |

---

## Code Style

### Path Aliases

The React package uses `@/*` as a path alias for `src/*`:

```tsx
// ✅ Use path alias
import { useCoreClient } from '@/hooks/shared/use-core-client';
import type { DomainTableProps } from '@/types/my-organization/domain-management/domain-table-types';

// ❌ Avoid relative paths for deep imports
import { useCoreClient } from '../../../hooks/shared/use-core-client';
```

### Import Order

ESLint enforces import ordering with newlines between groups, alphabetized within each group:

```tsx
// 1. External packages (node_modules)
import { BusinessError, ssoProviderQueryKeys } from '@auth0/universal-components-core';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

// 2. Internal imports (path alias)
import { showToast } from '@/components/auth0/shared/toast';
import { useCoreClient } from '@/hooks/shared/use-core-client';
import type { UseSsoProviderTableOptions } from '@/types/my-organization/idp-management/sso-provider/sso-provider-table-types';
```

### Query Keys

TanStack Query cache keys are defined in the core package and exported for consistent cache management:

```tsx
// packages/core/src/services/.../sso-provider-query-keys.ts
export const ssoProviderQueryKeys = {
  all: ['sso-providers'] as const,
  list: () => [...ssoProviderQueryKeys.all, 'list'] as const,
  organization: ['organization', 'details'] as const,
};
```

**Available query key exports from core:**

| Export                 | Usage                                    |
| ---------------------- | ---------------------------------------- |
| `ssoProviderQueryKeys` | SSO provider list, details, organization |
| `mfaQueryKeys`         | MFA factors                              |
| `domainQueryKeys`      | Domain list, providers                   |

### JSDoc Tags

Use these JSDoc tags for documentation:

| Tag         | Purpose                         | Example                           |
| ----------- | ------------------------------- | --------------------------------- |
| `@module`   | File/module name                | `@module use-domain-table`        |
| `@internal` | Mark as internal (not exported) | `@internal`                       |
| `@param`    | Parameter documentation         | `@param options - Hook options`   |
| `@returns`  | Return value documentation      | `@returns Hook state and methods` |

```tsx
/**
 * Internal SSO provider table service hook.
 * Handles data fetching and CRUD operations.
 * @module use-sso-provider-table-service
 * @internal
 */
```

---

## Anti-Patterns

- ❌ Consumers importing from internal source paths instead of package exports (e.g., use `@auth0/universal-components-react/spa` not `packages/react/src/...`)
- ❌ Using `@auth0/auth0-react` in RWA mode
- ❌ Hardcoding translations instead of using `useTranslator`
- ❌ Skipping `withServices` HOC for blocks requiring scopes
- ❌ Mutating CoreClient or context values directly
- ❌ Using `any` type without explicit justification
- ❌ Creating components without proper TypeScript props interface
- ❌ Ignoring schema validation for API inputs
- ❌ Storing sensitive data in client-accessible props
- ❌ Type casting (`as`) unless there is no other option
- ❌ Using linter/tsc skip annotations (`// @ts-ignore`, `// eslint-disable`) unless there is no other option
- ❌ Defining custom types for API request/response shapes when the SDK already exports them — always re-export SDK types via `type Alias = SDK.Type`
- ❌ Creating internal barrel files (index.ts with export \* from './x') in source subdirectories — export symbols directly from their leaf files instead; barrels break tree-shaking and hide where a symbol actually lives
- ❌ Defining component prop interfaces inside component files — all types should live in the `types/` directory for consistency and reusability

---

## PR Review Checklist

### Code Quality

- [ ] TypeScript strict mode compliance (no `any` without justification)
- [ ] Props interface defined in `types/` directory
- [ ] Translations use `useTranslator` hook
- [ ] Styling uses `getComponentStyles` utility
- [ ] Loading states handled with `Spinner` component

### Testing

- [ ] Unit tests for new hooks/utilities
- [ ] Component tests for new blocks
- [ ] Tests use `renderWithProviders` helper
- [ ] Coverage meets 80% threshold

### Documentation

- [ ] JSDoc comments for public APIs
- [ ] README updated if needed
- [ ] Docs-site page created for new components

### Architecture

- [ ] Blocks use appropriate `withServices` HOC
- [ ] Hooks follow `use{Feature}` naming
- [ ] Components follow folder structure conventions
- [ ] Proper separation between core and react packages

### Build & CI

- [ ] `pnpm build` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm format:check` passes
- [ ] No new dependencies without justification

---

## Dependency Graph

See the full dependency list in the respective `package.json` files:

- **Core package:** [`packages/core/package.json`](packages/core/package.json)
- **React package:** [`packages/react/package.json`](packages/react/package.json)

---

## Quick Start for Contributors

```bash
# 1. Clone and install
git clone https://github.com/auth0/auth0-ui-components
cd auth0-ui-components
pnpm install

# 2. Build all packages
pnpm build

# 3. Run docs site for local development
pnpm dev:docs

# 4. Make changes and test
pnpm test:watch

# 5. Validate before PR
pnpm format:check && pnpm lint && pnpm test && pnpm build

# 6. Commit with conventional format
pnpm commit

# 7. (Optional) Run an example app
cd examples/react-spa-npm && pnpm dev
# or
cd examples/next-rwa && pnpm dev
```

---

## Agent Skills Reference

This repository has additional AI agent skills installed for code reviews and audits.

### Installed Skills

| Skill                     | Location                                                                                                       | Purpose                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **React Best Practices**  | [`.github/skills/vercel-react-best-practices/AGENTS.md`](.github/skills/vercel-react-best-practices/AGENTS.md) | 40+ React/Next.js performance rules (waterfalls, bundle size, re-renders)  |
| **Web Design Guidelines** | [`.github/skills/web-design-guidelines/SKILL.md`](.github/skills/web-design-guidelines/SKILL.md)               | UI/UX accessibility and design patterns (fetches from remote)              |
| **Write Functional Test** | [`.claude/skills/write-functional-test/SKILL.md`](.claude/skills/write-functional-test/SKILL.md)               | Scope gate, structure and verification rules for `functional-tests/` specs |

### When to Apply

- **PR Reviews:** Reference React Best Practices for performance issues
- **Component Audits:** Use Web Design Guidelines for accessibility checks
- **New Features:** Apply both when creating new UI components
- **Functional Tests:** Use Write Functional Test when adding or changing anything in `functional-tests/`
