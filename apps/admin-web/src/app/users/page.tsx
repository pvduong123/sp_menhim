import { AppShell } from '../../components/AppShell';
import { ResourcePage } from '../../components/ResourcePage';

export default function UsersPage() {
  return (
    <AppShell>
      <ResourcePage
        title="Users & Roles"
        endpoint="/users?page=1&pageSize=50"
        columns={[
          { key: 'fullName', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role' },
          { key: 'status', label: 'Status' },
        ]}
        createFields={[
          { key: 'fullName', label: 'Full name', required: true },
          { key: 'email', label: 'Email', type: 'email', required: true },
          { key: 'password', label: 'Password', type: 'password', required: true },
          { key: 'role', label: 'Role: ADMIN/OPERATOR/VIEWER', required: true },
        ]}
      />
    </AppShell>
  );
}
