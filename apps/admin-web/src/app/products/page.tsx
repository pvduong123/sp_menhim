import { AppShell } from '../../components/AppShell';
import { ResourcePage } from '../../components/ResourcePage';

export default function ProductsPage() {
  return (
    <AppShell>
      <ResourcePage
        title="Product Posts"
        endpoint="/product-posts"
        pagination={{ pageSize: 20 }}
        detailHrefBase="/products"
        detailLinkKey="title"
        rowActions={{
          editHrefBase: '/products',
          editPathSuffix: '/edit',
          previewHrefBase: '/products',
          previewUrlKey: 'sourceUrl',
        }}
        columns={[
          { key: 'title', label: 'Product' },
          { key: 'sourcePlatform', label: 'Source' },
          { key: 'price', label: 'Price' },
          { key: 'status', label: 'Status' },
          { key: 'reviewStatus', label: 'Review' },
          { key: 'readinessStatus', label: 'Readiness' },
        ]}
        createFields={[
          { key: 'title', label: 'Product title', required: true },
          { key: 'description', label: 'Description' },
          { key: 'targetShopId', label: 'Target shop ID' },
          { key: 'price', label: 'Price', type: 'number' },
          { key: 'stock', label: 'Stock', type: 'number' },
        ]}
      />
    </AppShell>
  );
}
