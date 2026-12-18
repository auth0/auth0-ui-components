import CodeBlock from '../components/CodeBlock';
import TabbedCodeBlock from '../components/TabbedCodeBlock';

import { useTech } from '@/contexts/TechContext';

export default function GettingStarted() {
  const { selectedTech } = useTech();

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <div className="space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">
          Auth0 Universal Components{' '}
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
            BETA
          </span>
        </h1>
        <p className="text-xl text-gray-600">
          Professional React components for Auth0 authentication and identity management, designed
          to help you build secure and user-friendly applications faster.
        </p>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-lg font-semibold text-yellow-900 mb-2">What does "BETA" mean?</h3>
            <div className="text-yellow-800">
              <p>
                Our BETA components are stable and have been through rigorous testing. However, the
                component APIs (props, theming variables, etc.) may be subject to changes as we
                gather feedback. We do not recommend using BETA components in production
                applications.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-lg font-semibold text-blue-900 mb-2">Ready to Use</h3>
            <div className="text-blue-800">
              <p>
                Pre-built, fully functional components that integrate seamlessly with Auth0's
                authentication platform. Simply install, configure, and start building secure
                applications with multi-factor authentication support.
              </p>
            </div>
          </div>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">What's Included</h2>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 p-6 text-white shadow-xl">
            <div className="relative z-10">
              <div className="mb-3">
                <svg
                  className="w-8 h-8 text-white/90"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">My Account Components</h3>
              <p className="text-white/90 mb-4">
                Multi-factor authentication and user security management components.
              </p>
              <a
                href="/my-account"
                className="inline-flex items-center px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg font-medium transition-colors"
              >
                Learn More
                <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-8 translate-x-8"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-4 -translate-x-4"></div>
          </div>

          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-xl">
            <div className="relative z-10">
              <div className="mb-3">
                <svg
                  className="w-8 h-8 text-white/90"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">My Organization Components</h3>
              <p className="text-white/90 mb-4">
                Organization management and administration components.
              </p>
              <a
                href="/my-organization"
                className="inline-flex items-center px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg font-medium transition-colors"
              >
                Learn More
                <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-8 translate-x-8"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-4 -translate-x-4"></div>
          </div>
        </div>
      </section>

      {/* Installation */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Installation</h2>
        <div className="space-y-6">
          {/* NPM Installation */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Option 1: NPM Package</h3>
            <p className="text-gray-600 mb-4">Install the React package:</p>
            <TabbedCodeBlock
              tabs={[
                { label: 'npm', code: 'npm install @auth0/universal-components-react' },
                { label: 'pnpm', code: 'pnpm add @auth0/universal-components-react' },
              ]}
              language="bash"
            />
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> This method installs pre-built components from npm and is the
                recommended approach for most applications.
              </p>
            </div>
          </div>

          {/* Shadcn Installation */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Option 2: Shadcn CLI</h3>
            <p className="text-gray-600 mb-4">
              If you're using Shadcn, you can add individual blocks directly to your project.
            </p>

            {/* Alias prerequisite */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <p className="text-sm font-semibold text-amber-900 mb-2">
                Prerequisites: configure the <code>@</code> path alias
              </p>
              <p className="text-sm text-amber-800 mb-3">
                The installed components use <code>@/...</code> imports. Make sure your project has
                the alias set up before running the add command:
              </p>
              <div className="space-y-3">
                <CodeBlock
                  code={`// tsconfig.json
"paths": {
  "@/*": ["./src/*"]
}`}
                  language="json"
                  title="tsconfig.json"
                />
                <CodeBlock
                  code={`// vite.config.ts
import path from 'path';

resolve: {
  alias: {
    '@': path.resolve('./src'),
  },
},`}
                  language="ts"
                  title="vite.config.ts"
                />
                <CodeBlock
                  code={`// components.json
"aliases": {
  "components": "@/components",
  "utils": "@/lib/utils",
  "ui": "@/components/ui",
  "hooks": "@/hooks",
  "lib": "@/lib"
}`}
                  language="json"
                  title="components.json"
                />
              </div>
            </div>

            <CodeBlock
              code="npx shadcn@latest add @auth0/organization-details-edit"
              language="bash"
              title="Add Shadcn Block (e.g., OrganizationDetailsEdit)"
            />
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> This installs the React component source code in your{' '}
                <code>src/components/auth0/</code> directory along with all UI dependencies and the
                core package.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Prerequisites */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Prerequisites</h2>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <ul className="space-y-3 text-blue-800">
            <li className="flex items-start">
              <svg
                className="w-5 h-5 text-blue-600 mt-0.5 mr-3"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <strong>Auth0 Account:</strong> Sign up at{' '}
                <a
                  href="https://auth0.com"
                  className="text-blue-600 hover:underline font-medium"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  auth0.com
                </a>
              </div>
            </li>
            <li className="flex items-start">
              <svg
                className="w-5 h-5 text-blue-600 mt-0.5 mr-3"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <strong>React 16.11+:</strong> This package supports React 16.11.0 and above,
                including React 17, 18, and 19
              </div>
            </li>
            <li className="flex items-start">
              <svg
                className="w-5 h-5 text-blue-600 mt-0.5 mr-3"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <strong>Tailwind CSS Configured:</strong> Follow the{' '}
                <a
                  href="https://tailwindcss.com/docs/installation"
                  className="text-blue-600 hover:underline font-medium"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Tailwind CSS installation guide
                </a>
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* Peer Dependencies */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Peer Dependencies</h2>
        <p className="text-gray-600">
          The following packages must be installed in your application:
        </p>

        {selectedTech === 'react' && (
          <>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <ul className="space-y-2 text-gray-800">
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    react ^16.11.0 || ^17 || ^18 || ^19
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    react-dom ^16.11.0 || ^17 || ^18 || ^19
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    react-hook-form ^7.0.0
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    @tanstack/react-query ^4.0.0 || ^5.0.0
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    tailwindcss ^3.0.0 || ^4.0.0
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    @auth0/auth0-react ^2.0.0
                  </code>
                </li>
              </ul>
            </div>

            <TabbedCodeBlock
              tabs={[
                {
                  label: 'npm',
                  code: 'npm install react react-dom react-hook-form @tanstack/react-query tailwindcss @auth0/auth0-react',
                },
                {
                  label: 'pnpm',
                  code: 'pnpm add react react-dom react-hook-form @tanstack/react-query tailwindcss @auth0/auth0-react',
                },
              ]}
              language="bash"
              title="Install Peer Dependencies"
            />
          </>
        )}

        {selectedTech === 'nextjs' && (
          <>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <ul className="space-y-2 text-gray-800">
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    react ^16.11.0 || ^17 || ^18 || ^19
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    react-dom ^16.11.0 || ^17 || ^18 || ^19
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    react-hook-form ^7.0.0
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    @tanstack/react-query ^4.0.0 || ^5.0.0
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    tailwindcss ^3.0.0 || ^4.0.0
                  </code>
                </li>
                <li className="flex items-center">
                  <code className="text-sm bg-white px-3 py-1 rounded border">
                    @auth0/nextjs-auth0 ^4.0.0
                  </code>
                </li>
              </ul>
            </div>

            <TabbedCodeBlock
              tabs={[
                {
                  label: 'npm',
                  code: 'npm install react react-dom react-hook-form @tanstack/react-query tailwindcss @auth0/nextjs-auth0',
                },
                {
                  label: 'pnpm',
                  code: 'pnpm add react react-dom react-hook-form @tanstack/react-query tailwindcss @auth0/nextjs-auth0',
                },
              ]}
              language="bash"
              title="Install Peer Dependencies"
            />
          </>
        )}
      </section>

      {/* Component Configuration */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Component Configuration</h2>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-6">
          <div className="flex items-start">
            <svg
              className="w-6 h-6 text-amber-600 mt-0.5 mr-3 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <h3 className="text-lg font-medium text-amber-900 mb-2">Important</h3>
              <p className="text-amber-800 mb-3">
                Each component may require specific configuration in your Auth0 application. Before
                using any component, make sure to check its dedicated page for component-specific
                prerequisites and Auth0 setup requirements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Quick Start</h2>

        {selectedTech === 'react' && (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-blue-600 flex items-center gap-2">
              <span className="text-2xl">⚛️</span>
              React SPA
            </h3>

            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-3">
                1. Wrap Your App with Auth0Provider and Auth0ComponentProvider
              </h4>
              <CodeBlock
                code={`import { Auth0Provider } from '@auth0/auth0-react';
import { Auth0ComponentProvider } from '@auth0/universal-components-react/spa';
import '@auth0/universal-components-react/styles';

const domain = import.meta.env.VITE_AUTH0_DOMAIN;

function App() {
  return (
    <Auth0Provider
      domain={domain}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
      authorizationParams={{
        redirect_uri: window.location.origin
      }}
    >
      <Auth0ComponentProvider>
        {/* Your app components */}
      </Auth0ComponentProvider>
    </Auth0Provider>
  );
}`}
                language="tsx"
                title="App.tsx"
              />
            </div>

            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-3">
                2. Use an Auth0 Universal Component
              </h4>
              <CodeBlock
                code={`import { useAuth0 } from '@auth0/auth0-react';
import { OrganizationDetailsEdit } from '@auth0/universal-components-react';

function OrganizationManagementPage() {
  const { isAuthenticated, isLoading } = useAuth0();

  if (isLoading) return <div>Loading...</div>;
  if (!isAuthenticated) return <div>Please log in</div>;

  return (
    <div>
      <OrganizationDetailsEdit />
    </div>
  );
}`}
                language="tsx"
                title="OrganizationManagementPage.tsx"
              />
            </div>
          </div>
        )}

        {selectedTech === 'nextjs' && (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-blue-600 flex items-center gap-2">
              <span className="text-2xl">▲</span>
              Next.js (App Router)
            </h3>

            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-3">
                1. Set up Auth0ComponentProvider in Root Layout
              </h4>
              <CodeBlock
                code={`'use client';

import { Auth0ComponentProvider } from '@auth0/universal-components-react/rwa';
import '@auth0/universal-components-react/styles';

const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Auth0ComponentProvider
          mode="proxy"
          domain={domain}
          proxyConfig={{ baseUrl: '/' }}
        >
          {children}
        </Auth0ComponentProvider>
      </body>
    </html>
  );
}`}
                language="tsx"
                title="app/layout.tsx"
              />
            </div>

            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-3">
                2. Use an Auth0 Universal Component in a Page
              </h4>
              <CodeBlock
                code={`'use client';

import { OrganizationDetailsEdit } from '@auth0/universal-components-react';

export default function OrganizationManagementPage() {
  return (
    <div>
      <OrganizationDetailsEdit />
    </div>
  );
}`}
                language="tsx"
                title="OrganizationManagementPage.tsx"
              />
            </div>
          </div>
        )}
      </section>

      {/* Styling */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Styling</h2>
        <p className="text-gray-600">
          The package ships two stylesheets. Pick the one that matches how your application handles
          CSS.
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-100 text-violet-800">
                Recommended
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">styles.css</code>
            </h3>
            <p className="text-gray-600 text-sm">
              A self-contained stylesheet with all Tailwind utilities pre-compiled and scoped to
              Auth0 components. No Tailwind installation required.
            </p>
            <CodeBlock code={`import '@auth0/universal-components-react/styles';`} language="tsx" />
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Tailwind apps
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Tailwind v4 theme variables</h3>
            <p className="text-gray-600 text-sm">
              If your app already uses Tailwind v4, import the Auth0 CSS alongside Tailwind and
              define standard design tokens in your <code className="text-xs">:root</code> /{' '}
              <code className="text-xs">.dark</code> blocks (e.g.{' '}
              <code className="text-xs">--background</code>,{' '}
              <code className="text-xs">--primary</code>).
            </p>
            <CodeBlock
              code={`/* app.css */
@import "tailwindcss";
@import "@auth0/universal-components-react/tailwind";

:root {
  --background: oklch(1 0 0);
  --primary:    oklch(0.205 0 0);
  /* ... see Styling page for full list */
}`}
              language="css"
            />
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            <strong>When to use which:</strong> If your app does not use Tailwind, import{' '}
            <code className="text-xs">styles.css</code> — it is self-contained and works without
            Tailwind. If your app uses Tailwind v4, import{' '}
            <code className="text-xs">@auth0/universal-components-react/tailwind</code> and define
            the standard tokens in your <code className="text-xs">:root</code> /{' '}
            <code className="text-xs">.dark</code> blocks instead.
          </p>
        </div>

        <p className="text-gray-600">
          For full details on CSS variables, theming, and color modes, see the{' '}
          <a href="/styling" className="text-blue-600 hover:underline font-medium">
            Styling &amp; Theming
          </a>{' '}
          page.
        </p>
      </section>

      {/* Provider Configuration */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">
          Auth0ComponentProvider Configuration
        </h2>
        <p className="text-gray-600 mb-4">
          The <code className="text-sm bg-gray-100 px-2 py-1 rounded">Auth0ComponentProvider</code>{' '}
          accepts the following properties to configure the behavior and appearance of Auth0 UI
          Components:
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
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                  Required
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  domain
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">string</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Auth0 tenant domain (required if mode is 'proxy')
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  mode
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">'direct' | 'proxy'</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Authentication mode. Defaults to 'direct'
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  proxyConfig
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">{`{ baseUrl: string }`}</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Proxy configuration. Required if mode is 'proxy'
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  authContext
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">ContextInterface</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Custom React context for authentication. Use for custom SDKs
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  i18n
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">I18nOptions</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Internationalization settings including currentLanguage and fallbackLanguage
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  themeSettings
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">ThemeSettings</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Theme configuration including mode (light/dark), theme variant
                  (default/minimal/rounded), and CSS variables
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  toastSettings
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">ToastSettings</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Toast notification configuration including provider selection (sonner/custom),
                  positioning, duration, and custom toast methods
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  cacheConfig
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">QueryCacheConfig</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Controls TanStack Query caching (2 min stale / 5 min GC by default). Set{' '}
                  <code className="text-xs">enabled: false</code> to force fresh data.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  mfaStepUpSettings
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">MfaStepUpSettings</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Customizes the MFA step-up dialog: hide steps, add your own screens, and style it.
                  See{' '}
                  <a href="/with-mfa-step-up" className="text-blue-600 hover:underline">
                    withMfaStepUp
                  </a>
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  retryConfig
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">QueryRetryConfig</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Controls TanStack Query retries (3 for reads, 1 for writes by default). Set{' '}
                  <code className="text-xs">{'{ enabled: false }'}</code> to turn retries off. See
                  below.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  disableTokenRequestQueue
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">boolean</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Turns off the components' token request queue. Set it if your app queues its own
                  token requests.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  disablePermissionEnforcement
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">boolean</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  All permission-gated features are enabled, and the permissions API is not called.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  telemetry
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">boolean</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Defaults to <code className="text-xs">true</code>. Adds an{' '}
                  <code className="text-xs">Auth0-Client</code> header to requests, with the
                  component, the library version and the framework. Set{' '}
                  <code className="text-xs">false</code> to turn it off.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  previewMode
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">boolean</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Skips creating the API clients, so components can be shown with mock data, as the
                  docs do. Do not use it in an app that talks to Auth0.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  loader
                </td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  <code className="text-xs">React.ReactNode</code>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                <td className="px-4 py-2 text-sm text-gray-500">
                  Custom loading component to display during authentication initialization
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* proxyConfig Settings */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">proxyConfig</h3>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                    Required
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    baseUrl
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">string</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">Yes</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    URL to your authentication proxy server for server-side authentication (e.g.,
                    "/api/auth"). Required for RWA/Next.js mode.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    fetcher
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">
                      {'(url, init?, authParams?) => Promise<Response>'}
                    </code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">No</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Sends the requests instead of <code className="text-xs">fetch</code>, for
                    example to add your own headers. It receives the audience and scope of the
                    request as <code className="text-xs">authParams</code>.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* i18n Settings */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">i18n</h3>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                    Default
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    currentLanguage
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">string</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">"en"</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Current language code (e.g., "en", "es", "fr")
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    fallbackLanguage
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">string</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">"en"</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Fallback language code when translations are missing
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Theme Settings */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">themeSettings</h3>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                    Default
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    mode
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">"light" | "dark"</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">"light"</td>
                  <td className="px-4 py-2 text-sm text-gray-500">Theme color mode</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    theme
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">"default" | "minimal" | "rounded"</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">"default"</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Theme variant with different styling approaches
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    variables
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">ThemeVariables</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{'{}'}</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    CSS custom properties for common, light, and dark themes
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Available CSS Variables */}
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-3">Available CSS Variables</h4>

            <div className="space-y-4 text-sm text-blue-800">
              <div>
                <strong className="block mb-2">Common (applies to all themes):</strong>
                <div className="grid grid-cols-2 gap-2 ml-4">
                  <div>
                    <strong>Typography:</strong>
                    <ul className="list-disc ml-4 text-xs">
                      <li>
                        <code>--font-size-page-header</code>
                      </li>
                      <li>
                        <code>--font-size-page-description</code>
                      </li>
                      <li>
                        <code>--font-size-heading</code>
                      </li>
                      <li>
                        <code>--font-size-title</code>
                      </li>
                      <li>
                        <code>--font-size-subtitle</code>
                      </li>
                      <li>
                        <code>--font-size-body</code>
                      </li>
                      <li>
                        <code>--font-size-paragraph</code>
                      </li>
                      <li>
                        <code>--font-size-label</code>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <strong>Border Radius:</strong>
                    <ul className="list-disc ml-4 text-xs">
                      <li>
                        <code>--radius-xs</code> through <code>--radius-9xl</code>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <strong className="block mb-2">
                  Light & Dark (theme-specific colors and shadows):
                </strong>
                <div className="grid grid-cols-2 gap-2 ml-4">
                  <div>
                    <strong>Colors:</strong>
                    <ul className="list-disc ml-4 text-xs">
                      <li>
                        <code>--background</code>
                      </li>
                      <li>
                        <code>--foreground</code>
                      </li>
                      <li>
                        <code>--card</code>
                      </li>
                      <li>
                        <code>--card-foreground</code>
                      </li>
                      <li>
                        <code>--primary</code>
                      </li>
                      <li>
                        <code>--primary-foreground</code>
                      </li>
                      <li>
                        <code>--secondary</code>
                      </li>
                      <li>
                        <code>--secondary-foreground</code>
                      </li>
                      <li>
                        <code>--accent</code>
                      </li>
                      <li>
                        <code>--accent-foreground</code>
                      </li>
                      <li>
                        <code>--muted</code>
                      </li>
                      <li>
                        <code>--muted-foreground</code>
                      </li>
                      <li>
                        <code>--destructive</code>
                      </li>
                      <li>
                        <code>--destructive-foreground</code>
                      </li>
                      <li>
                        <code>--popover</code>
                      </li>
                      <li>
                        <code>--popover-foreground</code>
                      </li>
                      <li>
                        <code>--input</code>
                      </li>
                      <li>
                        <code>--border</code>
                      </li>
                      <li>
                        <code>--ring</code>
                      </li>
                      <li>
                        <code>--color-page</code>
                      </li>
                      <li>
                        <code>--color-info</code>
                      </li>
                      <li>
                        <code>--color-info-foreground</code>
                      </li>
                      <li>
                        <code>--color-success</code>
                      </li>
                      <li>
                        <code>--color-success-foreground</code>
                      </li>
                      <li>
                        <code>--color-warning</code>
                      </li>
                      <li>
                        <code>--color-warning-foreground</code>
                      </li>
                      <li>
                        <code>--color-destructive-border</code>
                      </li>
                      <li>
                        <code>--color-popover-border</code>
                      </li>
                      <li>
                        <code>--color-input-foreground</code>
                      </li>
                      <li>
                        <code>--color-input-muted</code>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <strong>Shadows:</strong>
                    <ul className="list-disc ml-4 text-xs">
                      <li>
                        <code>--shadow-bevel-*</code> (xs, sm, md, lg, xl, 2xl)
                      </li>
                      <li>
                        <code>--shadow-button-*</code> (resting, hover, focus)
                      </li>
                      <li>
                        <code>--shadow-button-destructive-*</code>
                      </li>
                      <li>
                        <code>--shadow-button-outlined-*</code>
                      </li>
                      <li>
                        <code>--shadow-input-*</code> (resting, hover, focus)
                      </li>
                      <li>
                        <code>--shadow-input-destructive-*</code>
                      </li>
                      <li>
                        <code>--shadow-checkbox-*</code> (resting, hover)
                      </li>
                      <li>
                        <code>--shadow-switch-*</code> (resting, hover, focus, thumb, thumb-dark)
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Toast Settings */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">toastSettings</h3>
          <p className="text-gray-600 mb-4">
            Toast settings support two provider types: Sonner (default) or custom. Each provider has
            its own configuration structure for better type safety.
          </p>

          {/* Sonner Provider */}
          <div className="mb-6">
            <h4 className="text-base font-medium text-gray-900 mb-3">Sonner Provider (Default)</h4>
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
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                      Default
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      provider
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">"sonner"</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">"sonner"</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Uses the built-in Sonner toast library
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      settings.position
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">ToastPosition</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                      "top-right"
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Position where toasts appear: "top-left", "top-right", "bottom-left",
                      "bottom-right", "top-center", "bottom-center"
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      settings.duration
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">number</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">4000</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Duration in milliseconds before toast auto-dismisses
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      settings.maxToasts
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">number</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">3</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Maximum number of toasts visible at once
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      settings.dismissible
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">boolean</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">true</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Whether toasts can be manually dismissed by user interaction
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      settings.closeButton
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">boolean</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">true</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Whether to show an explicit close button on toasts for better UX
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Custom Provider */}
          <div className="mb-6">
            <h4 className="text-base font-medium text-gray-900 mb-3">Custom Provider</h4>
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
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                      Required
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      provider
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">"custom"</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">Yes</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Uses your custom toast implementation
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      methods
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">CustomToastMethods</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">Yes</td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      Custom toast methods for success, error, warning, info, and dismiss actions
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Sonner Provider Example */}
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-3">Sonner Provider Example</h4>
            <div className="text-sm text-blue-800 space-y-3">
              <p>Using the built-in Sonner toast library with custom settings:</p>

              <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
                <pre>{`const toastSettings = {
  provider: 'sonner', // Optional, this is the default
  settings: {
    position: 'top-center',
    duration: 6000,
    maxToasts: 5,
    dismissible: true,
    closeButton: true // Enabled by default for better UX
  }
};`}</pre>
              </div>
            </div>
          </div>

          {/* Custom Provider Example */}
          <div className="mt-4 bg-purple-50 border border-purple-200 rounded-lg p-4">
            <h4 className="font-medium text-purple-900 mb-3">Custom Provider Example</h4>
            <div className="text-sm text-purple-800 space-y-3">
              <p>
                When using <code>provider: "custom"</code>, you need to provide custom methods:
              </p>

              <div className="bg-white rounded p-3 font-mono text-xs overflow-x-auto">
                <pre>{`const toastSettings = {
  provider: 'custom',
  methods: {
    success: (message: string) => {
      // Your custom success toast implementation
      myToastLibrary.success(message);
    },
    error: (message: string) => {
      // Your custom error toast implementation
      myToastLibrary.error(message);
    },
    warning: (message: string) => {
      // Your custom warning toast implementation
      myToastLibrary.warning(message);
    },
    info: (message: string) => {
      // Your custom info toast implementation
      myToastLibrary.info(message);
    },
    dismiss: (toastId?: string) => {
      // Your custom dismiss implementation
      myToastLibrary.dismiss(toastId);
    }
  }
};`}</pre>
              </div>
              <p>
                <strong>Note:</strong> Custom methods only receive the message text. Your custom
                implementation handles all styling, positioning, and timing.
              </p>
            </div>
          </div>
        </div>
        {/* Cache Config */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">cacheConfig</h3>
          <p className="text-gray-600 mb-4">
            Fine-tune TanStack Query caching for every Auth0 component. Defaults keep data fresh for
            2 minutes, garbage-collect after 5 minutes, and skip window-focus refetches.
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                    Default
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    enabled
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">boolean</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">true</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Toggle caching altogether. When set to false, stale data is disabled and cached
                    entries are cleared quickly.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    staleTime
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">number</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">120000</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Milliseconds before data becomes stale (2 minutes by default). Increase for
                    dashboards, decrease for critical workflows.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    gcTime
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">number</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">300000</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Milliseconds before inactive queries are garbage-collected (5 minutes by
                    default).
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    refetchOnWindowFocus
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    <code className="text-xs">boolean | "always"</code>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">false</td>
                  <td className="px-4 py-2 text-sm text-gray-500">
                    Controls whether queries refetch when the browser regains focus. Use
                    <span className="font-mono">"always"</span> for strict freshness.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="my-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900 space-y-2">
            <p>
              <strong>Disable caching:</strong> Pass{' '}
              <code className="text-xs">{`{ enabled: false }`}</code>. We automatically set{' '}
              <code className="text-xs">staleTime</code> to 0 and shorten the garbage-collection
              window to 5 seconds so every render fetches fresh data.
            </p>
            <p>
              <strong>Pro tip:</strong> Keep caching enabled but shorten{' '}
              <code className="text-xs">staleTime</code>
              when integrating with admin panels that require near-real-time updates.
            </p>
          </div>

          <TabbedCodeBlock
            title="cacheConfig examples"
            language="tsx"
            tabs={[
              {
                label: 'Tune TTL',
                code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  cacheConfig={{
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: true,
  }}
>
  <App />
</Auth0ComponentProvider>`,
              },
              {
                label: 'Disable cache',
                code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  cacheConfig={{ enabled: false }}
>
  <SensitiveFlow />
</Auth0ComponentProvider>`,
              },
            ]}
          />
        </div>
        {/* Retry Config */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">retryConfig</h3>
          <p className="text-gray-600 mb-4">
            Controls how many times a failed request is tried again. Reads are tried again up to 3
            times with growing delays, and writes once. A failed MFA step-up is not tried again.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full border border-gray-200 rounded-lg">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">
                    Property
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                    Default
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {[
                  [
                    'enabled',
                    'boolean',
                    'true',
                    'Set to false to turn off all retries. Then no queries or mutations settings may be given.',
                  ],
                  [
                    'queries.maxRetries',
                    'number',
                    '3',
                    'How many times a read is tried again. 0 turns it off.',
                  ],
                  [
                    'queries.maxRetryDelay',
                    'number',
                    '30000',
                    'The longest wait between tries, in milliseconds.',
                  ],
                  [
                    'queries.backoffMultiplier',
                    'number',
                    '2',
                    'How much longer each wait is than the one before.',
                  ],
                  [
                    'mutations.maxRetries',
                    'number',
                    '1',
                    'How many times a write is tried again. 0 turns it off.',
                  ],
                ].map(([name, type, fallback, description]) => (
                  <tr key={name}>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                      {name}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">
                      <code className="text-xs">{type}</code>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                      {fallback}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">{description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <TabbedCodeBlock
            title="retryConfig examples"
            language="tsx"
            tabs={[
              {
                label: 'Tune retries',
                code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  retryConfig={{
    queries: { maxRetries: 1, maxRetryDelay: 5000 },
    mutations: { maxRetries: 0 },
  }}
>
  <App />
</Auth0ComponentProvider>`,
              },
              {
                label: 'Turn off retries',
                code: `<Auth0ComponentProvider
  mode="proxy"
  domain="your-tenant.auth0.com"
  proxyConfig={{ baseUrl: '/api/auth' }}
  retryConfig={{ enabled: false }}
>
  <App />
</Auth0ComponentProvider>`,
              },
            ]}
          />
        </div>
        {/* MFA Step-Up Settings */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">mfaStepUpSettings</h3>
          <p className="text-gray-600 mb-4">
            When the server asks for MFA, one dialog opens for the whole app, whether the request
            came from a component or from your own call wrapped in{' '}
            <code className="text-xs">withMfaStepUp</code>. Use{' '}
            <code className="text-xs">mfaStepUpSettings</code> to hide steps, add your own screens
            and style the dialog. Every property is optional. For your own API calls, the supported
            factors, and Universal Login in place of the dialog, see{' '}
            <a href="/with-mfa-step-up" className="text-blue-600 hover:underline">
              withMfaStepUp
            </a>
            .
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
        </div>
      </section>

      {/* Next Steps */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Start Building</h2>
        <p className="text-lg text-gray-600 mb-6">
          Ready to add Auth0 components to your application? Choose your path:
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 p-6 text-white shadow-xl">
            <div className="relative z-10">
              <div className="mb-3">
                <svg
                  className="w-8 h-8 text-white/90"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">My Account Components</h3>
              <p className="text-white/90 mb-4">
                Multi-factor authentication and user security management components.
              </p>
              <a
                href="/my-account/user-mfa-management"
                className="inline-flex items-center px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg font-medium transition-colors"
              >
                Explore UserMFA
                <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-8 translate-x-8"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-4 -translate-x-4"></div>
          </div>

          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-xl">
            <div className="relative z-10">
              <div className="mb-3">
                <svg
                  className="w-8 h-8 text-white/90"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">My Organization Components</h3>
              <p className="text-white/90 mb-4">
                Organization management and administration components.
              </p>
              <a
                href="/my-organization"
                className="inline-flex items-center px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg font-medium transition-colors"
              >
                Explore My Organization
                <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-8 translate-x-8"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-4 -translate-x-4"></div>
          </div>
        </div>

        <div className="mt-8 bg-white border rounded-lg p-6">
          <h3 className="text-lg font-medium mb-3">Example Implementation</h3>
          <p className="text-gray-600 mb-4">
            See complete working examples in the "react-spa-npm", "react-spa-shadcn", "next-rwa"
            sample applications.
          </p>
          <a
            href="https://github.com/auth0/auth0-ui-components/tree/main/examples"
            className="text-blue-600 hover:underline font-medium"
            target="_blank"
            rel="noopener noreferrer"
          >
            View on GitHub →
          </a>
        </div>
      </section>
    </div>
  );
}
