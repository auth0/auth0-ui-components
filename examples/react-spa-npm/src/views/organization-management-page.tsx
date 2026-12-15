import { OrganizationDetailsEdit } from '@auth0/universal-components-react';
import { useMemo } from 'react';

import { config } from '../config/env';
import { useOrganizationSignIn } from '../hooks/use-organization-sign-in';

const OrganizationManagementPage = () => {
  const { signInToOrganization } = useOrganizationSignIn();

  // The session's organization is gone, so sign back in to the default one. That sign-in would
  // fail if the default itself was deleted, so it is not deletable here.
  const deleteAction = useMemo(
    () => ({
      onBefore: (organization: { id?: string }) => organization.id !== config.auth0.organization,
      onAfter: () => {
        void signInToOrganization(undefined, '/organization-management');
      },
    }),
    [signInToOrganization],
  );

  return (
    <div className="p-6 pt-8 space-y-6">
      <OrganizationDetailsEdit deleteAction={deleteAction} />
    </div>
  );
};

export default OrganizationManagementPage;
