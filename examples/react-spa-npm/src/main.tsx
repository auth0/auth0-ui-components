import { Auth0Provider, type AppState } from '@auth0/auth0-react';
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { BrowserRouter, useNavigate } from 'react-router-dom';

import './index.css';
import App from './App.tsx';
import { config } from './config/env.ts';
import i18n from './libs/i18n.ts';

// The default callback uses history.replaceState, which the router doesn't see, so appState.returnTo is lost.
function Auth0ProviderWithNavigate({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  return (
    <Auth0Provider
      domain={config.auth0.domain}
      clientId={config.auth0.clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        // Omitted from the authorize request when undefined
        organization: config.auth0.organization,
        audience: `https://${config.auth0.domain}/my-org/`,
      }}
      useMrrt={true}
      cacheLocation="localstorage"
      useRefreshTokens={true}
      interactiveErrorHandler="popup"
      onRedirectCallback={(appState?: AppState) =>
        void navigate(appState?.returnTo ?? window.location.pathname, { replace: true })
      }
    >
      {children}
    </Auth0Provider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <I18nextProvider i18n={i18n}>
          <App />
        </I18nextProvider>
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
  </StrictMode>,
);
