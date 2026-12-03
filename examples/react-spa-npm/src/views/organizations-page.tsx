import { useAuth0 } from '@auth0/auth0-react';
import { OrganizationSwitcher, OrganizationTable } from '@auth0/universal-components-react';
import { useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { config } from '../config/env';
import { useOrganizationSignIn } from '../hooks/use-organization-sign-in';

const DELETE_PARAM = 'deleteOrg';

const OrganizationsPage = () => {
  const { user } = useAuth0();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { signInToOrganization } = useOrganizationSignIn();
  const currentOrganizationId: string | undefined = user?.org_id;
  const currentOrganizationName: string | undefined = user?.org_name;

  const deleteAction = useMemo(
    () => ({
      // Only the signed-in organization can be deleted, so sign in to it and come back to confirm.
      onSwitchOrganization: (organization: { id: string }) =>
        void signInToOrganization(
          organization.id,
          `/organizations?${DELETE_PARAM}=${encodeURIComponent(organization.id)}`,
        ),
      // The sign-in after a delete falls back to the default organization, so it is not deletable.
      onBefore: (organization: { id: string }) => organization.id !== config.auth0.organization,
      // The session's organization is gone, so sign back in to the default one.
      onAfter: () => {
        void signInToOrganization(undefined, '/organizations');
      },
    }),
    [signInToOrganization],
  );

  return (
    <div className="p-6 pt-8 space-y-6">
      <div className="flex justify-end">
        {/* The default page size matches the table's, so both share one list request. */}
        <OrganizationSwitcher
          currentOrganizationId={currentOrganizationId}
          currentOrganizationName={currentOrganizationName}
          onSwitchOrganization={(organization) =>
            void signInToOrganization(organization.id, location.pathname)
          }
        />
      </div>
      <OrganizationTable
        currentOrganizationId={currentOrganizationId}
        onCreateOrganization={() => void navigate('/organizations/create')}
        deleteAction={deleteAction}
        deleteConfirmationOrganizationId={searchParams.get(DELETE_PARAM) ?? undefined}
      />
    </div>
  );
};

export default OrganizationsPage;
