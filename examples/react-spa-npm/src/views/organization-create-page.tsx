import { OrganizationCreate } from '@auth0/universal-components-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

const OrganizationCreatePage = () => {
  const navigate = useNavigate();

  const createAction = useMemo(
    () => ({
      onAfter: () => {
        void navigate('/organizations');
      },
    }),
    [navigate],
  );
  const backButton = useMemo(
    () => ({
      onClick: () => {
        void navigate('/organizations');
      },
    }),
    [navigate],
  );

  return (
    <div className="p-6 pt-8 space-y-6">
      <OrganizationCreate createAction={createAction} backButton={backButton} />
    </div>
  );
};

export default OrganizationCreatePage;
