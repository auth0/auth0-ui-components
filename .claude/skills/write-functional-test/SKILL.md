---
name: write-functional-test
description: Use when adding or changing a Playwright functional test in functional-tests/ (specs, page objects, fixtures, Management API helpers), or when deciding whether a behaviour deserves a functional test at all. Covers the testing philosophy, where code goes, the verification pattern, cleanup, and how to run and check the result.
---

# Writing functional tests

Suite: `functional-tests/`, Playwright against a live Auth0 tenant and the built `examples/react-spa-npm` app.
This skill is the single source for how to write specs. For a normal spec it is enough; don't read README or DESIGN by default.

- Need help with setup or config (tenant, scopes, env vars, Okta, CI, cleanup)? Read `functional-tests/README.md`.
- Need an overview of how the suite is designed and why? Read `functional-tests/DESIGN.md`.

Read only the section you need: list headings with `grep -n "^##" <file>`, then read that range.

Where things live outside the suite:

- Translation catalog: `packages/core/src/i18n/translations/en-US.json`
- Unit tests: `packages/react/src/**/__tests__/`
- Components: `packages/react/src/components/auth0/{my-organization,my-account,shared}/`

## 1. Functional test philosophy (do this first, do not skip)

The goal is to maximize production-risk coverage, not the number of functional tests. A functional test verifies meaningful behaviour across component, routing, API, authentication, authorization and persistence boundaries.

### Decide whether a scenario deserves one

The deciding question: **what would break in production while the unit tests still pass?** If you can't name something concrete, it's a unit test.

Signals that point to a functional test:

- It could fail because of how the frontend and backend fit together.
- The outcome depends on real authentication, authorization, tenant configuration, API behaviour or persisted state.
- It is a meaningful user workflow, a full task an admin does start to finish.

Don't reject a scenario just because its API response or its individual steps could be mocked. Each step may be unit-tested; the chain isn't.

If a request could mean either client or backend behaviour, work out which one decides before writing. Example: "inviting an existing email shows an error" is client validation if the form catches a duplicate in its own list, and a backend case if the server rejects someone who is already a member. Check the component source first (a client guard, a catalog error key). If that doesn't settle it, the behaviour is the My Org API's, which `lib/management-api.ts` can't probe: run the draft once and report the status you saw, rather than assuming.

### Choose the strategy

- **Real integration (default).** Real app, real backend. Use it for workflows, auth, authorization, API integration and persistence. Produce edge cases for real whenever the backend can: a duplicate gives a real 409, a non-admin user gives a real 403, a seeded limited connection gives limited access (see the limited-access tests in `specs/sso-provider-edit.spec.ts`).
- **Controlled response (exception).** Real app, with one response controlled through `page.route`. Use it only when the real backend can't produce the condition on demand (429, 5xx, network failure, timeouts), and only when the outcome depends on code unit tests don't run: no partial backend state after a 5xx partway through a multi-call flow, or recovering from a 429 to show real data (unit tests mock the core client and set `retry: false`, so the real SDK fetcher and the provider's retry config never run there). Say why in the test. A "toast appears on 500" check is a unit test.
  - The My Org API is cross-origin, so `route.fulfill` needs an `access-control-allow-origin` header for the app origin, or the browser reports a network error instead of your status.
  - Count the intercepted calls and assert the count, or a pattern that matches nothing passes without testing anything.
  - A fulfilled 429 shows up in the `browser-rate-limits` annotation (written by the `rateLimitLog` fixture); that one is yours, not environmental.
  - Keep the `page.route` in the spec next to the reason. It's test setup, not a locator.
- **Unit test.** Anything the browser decides alone: validation, enabled or disabled states, dirty tracking, render variants, empty states, loading states, formatting, and how the UI renders a given error.

The line between the last two: whether the real backend rejects a real condition is functional; how the UI displays an error it was handed is unit.

Never mock the behaviour the test is meant to verify.

### Verify independently

A success toast alone can pass against a no-op. After every write the end user makes, read it back through the Management API (see section 6). For a write that should fail, verify that nothing was written. For a read-only test, the independent source is the data you seeded through the Management API: assert the UI shows that exact data. A test without independent verification is not done.

### Prioritize by production risk

Rank by business impact if it breaks, likelihood of an integration failure, security and authorization impact, workflow criticality, and existing functional coverage. Prefer adding meaningful assertions to an existing journey over a new standalone test. Every test costs browser time, rate-limit budget and flake risk.

Keep it maintainable by following sections 2, 7 and 8: reuse page objects and fixtures, no duplicate coverage, each test seeds and cleans up its own data. The suite runs serialized and shares one session on purpose.

### State the decision before writing

In a few lines, say:

- What production behaviour it protects, and what would break without it.
- Why a functional test adds value over the unit tests.
- Real backend or controlled response, and why.

If unit tests cover it adequately, say why and don't add it.

### Deliberately not built

Don't re-add these without a real gap:

- Pagination and sorting: the forwarding logic is browser-side, and an E2E version needs exact row counts against a shared org.
- Member role filter and search: no backend API support, and the UI is intentionally hidden.
- SSO provider create wizard-state checks: browser-side. Guided setup is covered because it creates the provider mid-flow from live instructions.
- The domain verify action itself: needs a real TXT record and up to 48h propagation. Verified domains are seeded through the Management API instead.
- A save-button-disabled check: cut in favour of the existing unit test.

## 2. Where it goes

Fewer files, always.

- One spec per component area. Find the existing `specs/*.spec.ts` for the component or route and add a `test.describe` there.
- Extend the existing page object in `pages/`. Do not create a near-duplicate.
- A one-function helper goes next to the closest existing one (for example a Universal Login helper goes in `fixtures/auth.fixture.ts`), not in a new file.
- New spec file only when no existing spec covers that component area. Explain why a new file is necessary and proceed when implementation requires it.

## 3. Page objects (`pages/`)

All locators live here, none in specs. Selector priority:

1. Form-control ids and `getByLabel`
2. Role plus accessible name, with the name coming from `t(key)`
3. An existing testid as a scope root
4. A new testid, last resort: make the source change in the component, rebuild, and call it out in the report

Scope queries to `page.getByRole('main')` (the `root` locator). Dialogs and menus are portalled, so scope those to `page`.
Use `lib/menu.ts` `openMenuAndClick` for row menus.

## 4. Assertions on copy

Never hardcode our UI strings. Use `t('namespace.key', params)` from `lib/i18n.ts`, which reads the real `en-US.json`. A renamed key then fails loudly. Find the key in the catalog, do not guess it.

Exception: copy on pages we don't own (Universal Login, Okta sign-in) isn't in our catalog. Hardcode it, but only inside the page object or fixture that drives that page.

## 5. Spec shape

```ts
import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { expect, test } from '../fixtures/auth.fixture';
import { t } from '../lib/i18n';
import { createUser, deleteUser } from '../lib/management-api';
import { POLL_TIMEOUT_MS, pollRead } from '../lib/poll';
import { requireRunState } from '../lib/run-state';
import { watchToasts } from '../lib/toast';

const org = requireRunState();

function uniqueEmail(label: string): string {
  return `ft-${label}-${Date.now()}@example.com`;
}

test.describe('<Feature>', () => {
  let createdUserId: string | undefined;

  test.afterEach(async () => {
    if (createdUserId) await deleteUser(createdUserId).catch(() => undefined);
  });

  test('<user-visible outcome>, verified via the Management API', async ({ page }) => {
    // 1. Seed through the Management API (machine), then wait for it to be readable.
    // 2. Drive the component as the end user through the page object.
    // 3. const toasts = await watchToasts(page) BEFORE the click that triggers it.
    // 4. await toasts.expectSuccess(t('...'));
    // 5. Independently verify the write with expect.poll(pollRead(...), { timeout: POLL_TIMEOUT_MS }).
  });
});
```

Rules:

- Import `test` and `expect` from the fixture you need:
  - `fixtures/auth.fixture.ts`: default, the logged-in CI user.
  - `fixtures/domain.fixture.ts`: seeded pending and verified domains.
  - `fixtures/organization.fixture.ts`: a second throwaway org.
  - `fixtures/sso-provider.fixture.ts`: a provider created through the wizard (`wizardProvider`).
  - Need two? Combine them with `mergeTests` (see `specs/sso-provider-edit.spec.ts`).
- `uniqueEmail` is a local function in each spec, not a shared helper. Keep the `ft-<label>-<ms>@example.com` shape.
- Take the org from `requireRunState()`. It holds `orgId` and `orgName` only.
- Routes come from `reactSpaNpmApp.routes`, never typed URLs.
- Describe names and test names state the user-visible outcome, not the implementation.
- Error toasts: `toasts.expectError(t(key))` when the catalog has a specific message, `toasts.expectAnyError()` when it doesn't (see `specs/step-up.spec.ts`).

### Timeouts

- Default to `playwright.config.ts`: test 60s local / 120s CI, `expect` 30s. Don't pass `timeout` to actions or assertions in a spec.
- Never raise a timeout to fix a flake. Find the real wait first: locator, precondition, rate limit, toast watcher timing.
- Management API polls use `POLL_TIMEOUT_MS`; don't invent another number.
- If a step is genuinely slow (external IdP popup, a rate-limit window), put a named constant with a one-line reason in the page object or lib, not a bare number in the spec.
- A whole test that is known to be slow: prefer `test.slow()` over `test.setTimeout(n)`, and say why next to it.
- Short per-attempt timeouts inside a `toPass` retry loop are fine; they only ever go below the default.
- No `waitForTimeout` or sleeps in specs. Rely on auto-waiting and `expect.poll`. The only exception is a documented rate-limit window, kept in lib or a page object.
- Some older specs predate these rules (bare numbers, `test.setTimeout`, an in-spec rate-limit sleep). Don't copy them, and don't rewrite them in bulk; fix a spec's timeouts when you're already changing it.

## 6. Verify independently, read live

A UI success message alone can pass against a no-op. After every write the end user makes, the machine reads it back through `lib/management-api.ts` and the assertion goes through `expect.poll(pollRead(read, onError))`. Pick an `onError` value that does not satisfy the assertion.

State rule: cache identity (org id, connection name, role id), read anything editable (display name, branding, members, roles) live at the moment of assertion. Never add mutable fields to `RunState`.

Preconditions are not expectations. If the component fetches once on mount, wait for the seeded data to be readable (`waitForOrgMember`, `waitForMemberRole`, `waitForPropagation`) before navigating.

Never write the run org's details (the fields the organization details component edits: display name, branding, metadata) through the Management API in a spec. Only the component under test may change them, or the assertion proves nothing. Seeding members, roles, invitations, domains and org connections through the Management API is fine.

If a needed Management API call is missing, add a small typed function to `lib/management-api.ts` that goes through the existing `mgmt()` helper (throttle and 429 retry). Do not call `fetch` directly. If it needs a new M2M scope, say so; the README scope list and the tenant must change too.

## 7. Seeding, sessions and cleanup

- Seed by Management API when the flow is not what the test is about: users, roles, members, invitations, domains.
- SSO providers are the exception. Create them through the wizard (`wizardProvider` fixture or `SsoProviderCreatePage.createOidcProvider`), because providers made outside it are hidden from the org's lists. Their connections are named `con-org-<orgId>-*`, and cleanup removes them once the org is gone.
- Every created resource is deleted in `afterEach`/`afterAll` with `.catch(() => undefined)`. Some older tests delete invitations inline at the end of the test, which leaks them when the test fails; don't copy that.
- Names must match the patterns in `scripts/cleanup-stale-resources.ts`: `ft-<label>-<ms>@example.com`, `ft-role-<ms>`, `ci-org-<ms>-<suffix>`. If you introduce a new resource kind or naming, update that script in the same change and check with `pnpm run cleanup:stale --dry-run`.
- Use reserved `example.com` addresses so no email reaches a real person.
- Any test that signs in as a different user, or deletes or switches the session's org, must run in an empty session that is never written back: `test.use(freshSession)` from `fixtures/auth.fixture.ts`. Then sign in with `loginWithPassword` (another user) or `signInAsCiUser` (see `specs/organization-management.spec.ts`). Without this, the test overwrites the shared CI session for every test after it.
- Never change the CI user's own roles or membership; every later test needs them. Seed a separate user to act on.
- Other tests must never delete the run org.

## 8. Flake and rate-limit traps

- Toasts: always `watchToasts(page)` before the trigger, never `innerText` polling. Create it after any full page load, which drops the watcher.
- Eager reads: the My Account org list and create have per-user per-minute limits on the FT tenant. Reuse `OrganizationTablePage.waitForOrganizations`; do not add raw retries.
- Rate-limit 429s and blocked CORS preflights are often environmental, not an app bug. The `rateLimitLog` fixture records them in the `browser-rate-limits` annotation; check it before blaming the component.
- Refresh token rotation is handled by the fixture. New specs need no extra session code.
- Secrets: never print env values, tokens, passwords, TOTP secrets. Read env through `env` from `env.ts`, not `process.env`, for required variables.

## 9. Running and checking

1. `nvm use` in `functional-tests/` first (pinned Node 22.22.3).
2. After any package source change run `pnpm build` at the repo root; the app runs `dist/`, not source.
3. Stale servers: check what holds the port with `lsof -nP -iTCP:5173 -sTCP:LISTEN`. Kill it only if it is a leftover test server from this repo; leave unrelated dev servers alone.
4. Fast loop: `pnpm run test specs/<file>.spec.ts --grep "<name>"`. It runs `org:setup`, forwards the args to `playwright test`, then runs `org:teardown` even when tests fail. If `org:setup` itself fails, teardown does not run: run `pnpm run org:teardown` if `.run-state.json` exists, otherwise `pnpm run cleanup:stale`. Don't run the three steps by hand.
5. Never run the full suite. Run the changed spec plus 3 to 4 related specs once (those exercising any shared code you touched). Say which were skipped.
6. Before reporting done: `pnpm type-check` in `functional-tests/`, and `pnpm exec eslint functional-tests` from the repo root.
7. A new test must pass at least twice in a row, and should fail when the behaviour is broken. If you cannot show it would catch a regression, say so.

## 10. Report back

State: the production behaviour protected, real backend or controlled response, which spec and page object you extended, what is verified independently, what you ran (and what you skipped), and any new scope, flag, tenant or component source change needed. Do not claim a pass you did not see.
