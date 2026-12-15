import CodeBlock from '../components/CodeBlock';
import TabbedCodeBlock from '../components/TabbedCodeBlock';

export default function WithMfaStepUpDocs() {
  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <div className="space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">withMfaStepUp</h1>
        <p className="text-xl text-gray-600">
          Asks the user to pass MFA when your own API call needs it, then runs the call again.
        </p>
      </div>

      {/* Provider settings */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">Configure the dialog</h2>
        <p className="text-gray-600">
          One dialog opens for the whole app, whether the request came from a component or from your
          own call wrapped in <code className="text-xs">withMfaStepUp</code>. Pass{' '}
          <code className="text-xs">mfaStepUpSettings</code> to{' '}
          <code className="text-xs">Auth0ComponentProvider</code> to hide steps, add your own
          screens and style the dialog. Every property is optional.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                  Property
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {[
                {
                  name: 'flow.add',
                  type: 'MfaCustomStep[]',
                  description:
                    'Your own steps. Each has an id, and optionally before or after (a step path to place it next to) and when (a condition that narrows when it shows).',
                },
                {
                  name: 'flow.hide',
                  type: 'Record<step, boolean | condition>',
                  description:
                    'Skip a built-in step: enroll.install, enroll.recovery or challenge.confirm. Pass true, or a condition that receives the flow facts. challenge.confirm is hidden by default for a user with one method. Pass false to keep it.',
                },
                {
                  name: 'flow.skipListForSingleOption',
                  type: 'boolean',
                  description:
                    'Skip the method list when the user has only one option. On by default. Pass false to keep the list.',
                },
                {
                  name: 'screens',
                  type: 'Record<step, Component>',
                  description:
                    'The screen of each added step, by its id, or a replacement for a built-in step, by its path. MFA_STATE.verified and MFA_STATE.unavailable replace the "Verification complete" screen and the screen shown when the flow cannot continue. A screen receives snapshot, machine and classes.',
                },
                {
                  name: 'actionsAlign',
                  type: "'left' | 'center' | 'right'",
                  description:
                    "Where the buttons at the bottom of the built-in screens sit. Defaults to 'right'.",
                },
                {
                  name: 'classes',
                  type: 'MfaStepUpClasses',
                  description:
                    'Class names added to the parts of the dialog. All 19 keys are listed below.',
                },
              ].map(({ name, type, description }) => (
                <tr key={name}>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    {name}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">{type}</code>
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 space-y-3">
          <h3 className="text-lg font-medium text-gray-900">classes</h3>
          <p className="text-gray-600">
            Each key adds your class names to one part of the dialog. They are added to the
            defaults, not instead of them.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border border-gray-200 rounded-lg">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/3">
                    Key
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Styles
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {[
                  ['MfaStepUp-dialogContent', 'The dialog box itself.'],
                  [
                    'MfaStepUp-header',
                    'The header of each screen, holding its title and description.',
                  ],
                  ['MfaStepUp-title', 'The title of each screen.'],
                  ['MfaStepUp-description', 'The description under the title.'],
                  ['MfaStepUp-actions', 'The row of buttons at the bottom of a screen.'],
                  [
                    'MfaStepUp-primaryButton',
                    'The main button of a screen, such as Continue or Verify.',
                  ],
                  ['MfaStepUp-secondaryButton', 'The other buttons, such as Back and Cancel.'],
                  ['MfaStepUp-link', 'Actions that look like links, such as Resend.'],
                  [
                    'MfaStepUp-field',
                    'Inputs: the code, the phone number or email, and the copyable fields.',
                  ],
                  [
                    'MfaStepUp-methodGroup',
                    'A group of methods in the list, such as all authenticator apps.',
                  ],
                  ['MfaStepUp-methodGroupTitle', 'The heading of a group of methods.'],
                  ['MfaStepUp-card', 'The card of one method the user can pick.'],
                  ['MfaStepUp-qrCode', 'The box around the QR code.'],
                  ['MfaStepUp-storeCard', 'The app store cards on the Guardian install screen.'],
                  ['MfaStepUp-recoveryCode', 'Each recovery code field.'],
                  [
                    'MfaStepUp-statusIcon',
                    'The round icon on the "Verification complete" screen and on the push approved, denied and expired screens.',
                  ],
                  ['MfaStepUp-pushStatus', 'The "waiting for approval" line on the push screen.'],
                  ['MfaStepUp-message', 'The message when the step-up cannot continue.'],
                  ['MfaStepUp-loading', 'The loading state while the flow starts.'],
                ].map(([key, styles]) => (
                  <tr key={key}>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      <code className="text-xs">{key}</code>
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">{styles}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="my-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900 space-y-2">
          <p>
            <strong>Step paths:</strong> <code className="text-xs">list</code>,{' '}
            <code className="text-xs">enroll.install</code>,{' '}
            <code className="text-xs">enroll.contact</code>,{' '}
            <code className="text-xs">enroll.qr</code>,{' '}
            <code className="text-xs">enroll.verify</code>,{' '}
            <code className="text-xs">enroll.recovery</code>,{' '}
            <code className="text-xs">challenge.confirm</code>,{' '}
            <code className="text-xs">challenge</code> and{' '}
            <code className="text-xs">challenge.newRecoveryCode</code>. Use{' '}
            <code className="text-xs">MFA_STEP</code> instead of typing them.
          </p>
          <p>
            <strong>Placing a step:</strong> A step you add shows only where the step it is placed
            next to applies. Use <code className="text-xs">before</code> or{' '}
            <code className="text-xs">after</code>, not both. A step without either goes last.
          </p>
        </div>

        <TabbedCodeBlock
          title="mfaStepUpSettings examples"
          language="tsx"
          tabs={[
            {
              label: 'Add a screen',
              code: `import { MFA_STEP, type MfaStepScreenProps } from '@auth0/universal-components-react';

function TermsScreen({ machine }: MfaStepScreenProps) {
  return (
    <div>
      <p>Accept the terms to continue.</p>
      <button onClick={() => machine.back()}>Back</button>
      <button onClick={() => machine.next()}>Accept</button>
    </div>
  );
}

<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  mfaStepUpSettings={{
    flow: { add: [{ id: 'terms', after: MFA_STEP.list }] },
    screens: { terms: TermsScreen },
  }}
>
  <App />
</Auth0ComponentProvider>`,
            },
            {
              label: 'Replace a state screen',
              code: `import { MFA_STATE, type MfaStepScreenProps } from '@auth0/universal-components-react';

function VerifiedScreen() {
  return <p>You are verified. Continuing…</p>;
}

function UnavailableScreen({ snapshot, machine }: MfaStepScreenProps) {
  return (
    <div>
      <p>We cannot continue: {snapshot.reason}</p>
      <button onClick={() => machine.cancel()}>Close</button>
    </div>
  );
}

<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  mfaStepUpSettings={{
    screens: {
      [MFA_STATE.verified]: VerifiedScreen,
      [MFA_STATE.unavailable]: UnavailableScreen,
    },
  }}
>
  <App />
</Auth0ComponentProvider>`,
            },
            {
              label: 'Hide steps',
              code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  mfaStepUpSettings={{
    flow: { hide: { [MFA_STEP.recovery]: true } },
  }}
>
  <App />
</Auth0ComponentProvider>`,
            },
            {
              label: 'Keep every step',
              code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  mfaStepUpSettings={{
    flow: {
      skipListForSingleOption: false,
      hide: { [MFA_STEP.confirm]: false },
    },
  }}
>
  <App />
</Auth0ComponentProvider>`,
            },
            {
              label: 'Style the dialog',
              code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  mfaStepUpSettings={{
    actionsAlign: 'center',
    classes: {
      'MfaStepUp-title': 'text-xl',
      'MfaStepUp-primaryButton': 'rounded-full',
    },
  }}
>
  <App />
</Auth0ComponentProvider>`,
            },
          ]}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">How the steps go</h2>
        <p className="text-gray-600">
          The dialog goes through the steps the user needs, and skips the ones they don't. You can
          hide steps or add your own, as shown above.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">
                  The user
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Steps
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {[
                [
                  'Has one method',
                  'Straight to the code. The method list and the confirm step are skipped, and the code or push is sent when the screen opens.',
                ],
                [
                  'Has several methods',
                  'Choose a method, confirm it, then the code (or the push waits for approval).',
                ],
                [
                  'Has none, and has to enroll',
                  'Choose a method, then the steps of that method (see the table below), then the code. Recovery codes are shown last, when the tenant returns them.',
                ],
                [
                  'Passed MFA',
                  'A short screen says so ("Verification complete", or "Request approved" for a push). Then the dialog closes and your call runs again.',
                ],
              ].map(([who, steps]) => (
                <tr key={who}>
                  <td className="px-4 py-2 text-sm font-medium text-gray-900">{who}</td>
                  <td className="px-4 py-2 text-sm text-gray-500">{steps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-gray-600">
          To keep the method list and the confirm step for a user with one method, see the
          &quot;Keep every step&quot; example above.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">Supported factors</h2>
        <p className="text-gray-600">
          The dialog offers the methods your tenant has enabled and the server asks for. These are
          the ones it can handle:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/5">
                  Factor
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                  Verify
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                  Enroll
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  How it works
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {[
                [
                  'Authenticator app (OTP)',
                  'Yes',
                  'Yes',
                  'The user enters the 6-digit code from the app. Enrolling shows a QR code, and the key to type in by hand.',
                ],
                [
                  'SMS',
                  'Yes',
                  'Yes',
                  'A code is sent by text message. Enrolling asks for the phone number first.',
                ],
                [
                  'Voice',
                  'Yes',
                  'Yes',
                  'A code is read out in a call. Enrolling asks for the phone number first.',
                ],
                [
                  'Email',
                  'Yes',
                  'Yes',
                  'A code is sent by email. Enrolling asks for the address first.',
                ],
                [
                  'Push (Guardian)',
                  'Yes',
                  'Yes',
                  'The user approves a notification in the Guardian app. In a single-page app the dialog waits for the answer and shows approved, denied or expired. In proxy mode (regular web apps) it cannot check a push, so it asks for the code from the Guardian app instead. Enrolling shows how to install the app, then a QR code to scan.',
                ],
                [
                  'Recovery code',
                  'Yes',
                  'No',
                  'The user enters a saved code. It is used up, and the dialog shows the replacement. Recovery codes are shown when a user enrolls a first method and the tenant returns them.',
                ],
              ].map(([factor, verify, enroll, how]) => (
                <tr key={factor}>
                  <td className="px-4 py-2 text-sm font-medium text-gray-900">{factor}</td>
                  <td className="px-4 py-2 text-sm text-gray-500">{verify}</td>
                  <td className="px-4 py-2 text-sm text-gray-500">{enroll}</td>
                  <td className="px-4 py-2 text-sm text-gray-500">{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900">
          <strong>Not supported:</strong> security keys (WebAuthn) and other authenticator types.
          Passkeys are a way to log in, not a second factor, so MFA never offers them. The dialog
          leaves security keys out of the list. A user who has only methods like these, or whose
          tenant offers only a security key to enroll, sees &quot;Security keys and passkeys
          aren&apos;t supported here yet&quot;, with the hint to add another verification method,
          like an authenticator app or SMS, and try again. When the user closes it with Cancel, the
          call fails with an <code className="text-xs">MfaStepUpError</code> whose code is{' '}
          <code className="text-xs">unsupported_authenticators</code> (closing it with Escape or the
          X gives <code className="text-xs">cancelled</code>). A user with no methods at all sees
          &quot;No authentication methods available.&quot; (code{' '}
          <code className="text-xs">no_authenticators</code>).
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">
          Universal Login instead of the dialog (single-page apps)
        </h2>
        <p className="text-gray-600">
          By default the dialog handles <code className="text-xs">mfa_required</code> inside your
          app. If you would rather have the user complete MFA on the Universal Login page, set{' '}
          <code className="text-xs">interactiveErrorHandler</code> on the{' '}
          <code className="text-xs">Auth0Provider</code> from{' '}
          <code className="text-xs">@auth0/auth0-react</code>. It is an option of that SDK, so it
          does not go on <code className="text-xs">Auth0ComponentProvider</code>.
        </p>
        <CodeBlock
          title="Auth0Provider"
          language="tsx"
          code={`import { Auth0Provider } from '@auth0/auth0-react';
import { Auth0ComponentProvider } from '@auth0/universal-components-react/spa';

<Auth0Provider
  domain="your-tenant.auth0.com"
  clientId="your-client-id"
  authorizationParams={{ redirect_uri: window.location.origin }}
  useRefreshTokens
  useMrrt
  cacheLocation="localstorage"
  interactiveErrorHandler="popup"
>
  <Auth0ComponentProvider>
    <App />
  </Auth0ComponentProvider>
</Auth0Provider>`}
        />
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900 space-y-2">
          <p>
            <strong>What it does:</strong> when a token request gets{' '}
            <code className="text-xs">mfa_required</code>, the SDK opens Universal Login in a popup,
            keeps the audience and scope of the request, and returns the token once the user
            finishes. The dialog does not open for those requests, because the SDK handles the error
            before it reaches the library.
          </p>
          <p>
            <strong>It is a popup, not a redirect.</strong>{' '}
            <code className="text-xs">&apos;popup&apos;</code> is the only value the SDK accepts.
            For a full-page redirect you handle the error in your own code and call{' '}
            <code className="text-xs">loginWithRedirect</code> with the same audience and scope. The
            library does not do that for you.
          </p>
          <p>
            <strong>Only token requests are affected.</strong> The option applies to{' '}
            <code className="text-xs">getTokenSilently()</code>. An{' '}
            <code className="text-xs">mfa_required</code> answer that comes back from an API call is
            still handled by the dialog, including calls wrapped in{' '}
            <code className="text-xs">withMfaStepUp</code>.
          </p>
          <p>
            <strong>If the popup fails</strong> (blocked by the browser, or the user closes it), the
            SDK throws the error to the caller, and it shows up like any other failed request.
          </p>
          <p>
            <strong>Regular web apps:</strong> this option is for single-page apps. In proxy mode
            the dialog is used.
          </p>
          <p>
            <strong>Version:</strong> the option is in{' '}
            <code className="text-xs">@auth0/auth0-spa-js</code> 2.17.1, the version{' '}
            <code className="text-xs">@auth0/auth0-react</code> 2.15.1 resolves to, and in later
            versions.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">When to use it</h2>
        <p className="text-gray-600">
          The Auth0 components ask for MFA on their own. Use{' '}
          <code className="text-xs">withMfaStepUp</code> for calls you make yourself, with your own
          fetcher or SDK client. If the server answers <code className="text-xs">mfa_required</code>
          , the MFA step-up dialog opens. Once the user passes MFA, your call runs again and returns
          its result.
        </p>
        <p className="text-gray-600">
          The dialog comes from <code className="text-xs">Auth0ComponentProvider</code>, so your
          call must run under it. To customize the dialog, see{' '}
          <code className="text-xs">mfaStepUpSettings</code> above.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">Usage</h2>
        <CodeBlock
          title="withMfaStepUp"
          language="tsx"
          code={`import { withMfaStepUp } from '@auth0/universal-components-react';

async function updateProfile(accessToken: string, data: object) {
  const response = await withMfaStepUp(() =>
    fetch('https://api.example.com/profile', {
      method: 'PATCH',
      headers: { Authorization: \`Bearer \${accessToken}\`, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  );
  return response.json();
}`}
        />
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900 space-y-2">
          <p>
            <strong>Pass a function, not a promise.</strong> A promise has already sent the request
            and cannot be sent again. The function runs again after MFA, so it must be safe to
            repeat.
          </p>
          <p>
            <strong>What counts as MFA required.</strong> A thrown error with the Auth0{' '}
            <code className="text-xs">mfa_required</code> body, or a{' '}
            <code className="text-xs">403</code> response whose body is{' '}
            <code className="text-xs">mfa_required</code>. Your API has to return that body, with
            the <code className="text-xs">mfa_token</code>, for the dialog to open.
          </p>
          <p>
            <strong>One dialog.</strong> Calls that need MFA at the same time share the same dialog.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-gray-900">When the user cancels</h2>
        <p className="text-gray-600">
          If the user closes the dialog, or MFA cannot be completed, the call rejects with an{' '}
          <code className="text-xs">MfaStepUpError</code>. Any other error from your call is thrown
          unchanged, so a normal <code className="text-xs">try/catch</code> works.
        </p>
        <CodeBlock
          title="Handling errors"
          language="tsx"
          code={`try {
  const response = await withMfaStepUp(() => fetch(url, init));
  return await response.json();
} catch (error) {
  showError(error); // includes the case where the user cancelled MFA
}`}
        />
      </section>
    </div>
  );
}
