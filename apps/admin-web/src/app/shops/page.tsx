import { AppShell } from '../../components/AppShell';
import { ResourcePage } from '../../components/ResourcePage';

export default function ShopsPage() {
  return (
    <AppShell>
      <ResourcePage
        title="Target Shops"
        endpoint="/target-shops?page=1&pageSize=50"
        columns={[
          { key: 'name', label: 'Shop' },
          { key: 'internalCode', label: 'Code' },
          { key: 'contactEmail', label: 'Email' },
          { key: 'status', label: 'Status' },
        ]}
        createFields={[
          { key: 'name', label: 'Shop name', required: true },
          { key: 'internalCode', label: 'Internal code', required: true },
          { key: 'contactEmail', label: 'Contact email', type: 'email' },
        ]}
      />
    </AppShell>
  );
}
