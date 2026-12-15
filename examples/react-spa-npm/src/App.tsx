import { useAuth0 } from '@auth0/auth0-react';
import { Auth0ComponentProvider } from '@auth0/universal-components-react/spa';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Routes, Route, Navigate } from 'react-router-dom';

import { Navbar } from './components/nav-bar';
import { Sidebar } from './components/side-bar';
import { config } from './config/env';
import DomainManagementPage from './views/domain-management-page';
import HomePage from './views/home-page';
import InvitationLoginPage from './views/invitation-login-page';
import MemberDetailPage from './views/member-detail-page';
import MemberManagementPage from './views/member-management-page';
import MFAPage from './views/mfa-page';
import PasskeyPage from './views/passkey-page';
import OrganizationCreatePage from './views/organization-create-page';
import OrganizationManagementPage from './views/organization-management-page';
import OrganizationsPage from './views/organizations-page';
import ProfilePage from './views/profile-page';
import SsoProviderCreatePage from './views/sso-provider-create-page';
import SsoProviderEditPage from './views/sso-provider-edit-page';
import SsoProviderPage from './views/sso-provider-page';
import { useDarkMode } from './hooks/use-dark-mode';

// Protected Route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth0();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

function AppContent() {
  const { isAuthenticated } = useAuth0();

  return (
    <div className="min-h-screen bg-background" data-theme="default">
      <Navbar />
      {isAuthenticated && <Sidebar />}
      <main className={`pt-16 ${isAuthenticated ? 'ml-64' : ''}`}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth/login" element={<InvitationLoginPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mfa"
            element={
              <ProtectedRoute>
                <MFAPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/passkeys"
            element={
              <ProtectedRoute>
                <PasskeyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organization-management"
            element={
              <ProtectedRoute>
                <OrganizationManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizations"
            element={
              <ProtectedRoute>
                <OrganizationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizations/create"
            element={
              <ProtectedRoute>
                <OrganizationCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sso-providers"
            element={
              <ProtectedRoute>
                <SsoProviderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sso-provider/create"
            element={
              <ProtectedRoute>
                <SsoProviderCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sso-provider/edit/:id"
            element={
              <ProtectedRoute>
                <SsoProviderEditPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/domain-management"
            element={
              <ProtectedRoute>
                <DomainManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/member-management/:user_id"
            element={
              <ProtectedRoute>
                <MemberDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/member-management"
            element={
              <ProtectedRoute>
                <MemberManagementPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  const { i18n } = useTranslation();
  const isDarkMode = useDarkMode();

  return (
    <Auth0ComponentProvider
      i18n={{ currentLanguage: i18n.language }}
      themeSettings={{
        theme: 'default',
        mode: isDarkMode ? 'dark' : 'light',
      }}
      cacheConfig={
        config.queryStaleTimeMs === undefined ? undefined : { staleTime: config.queryStaleTimeMs }
      }
    >
      <AppContent />
    </Auth0ComponentProvider>
  );
}

export default App;
