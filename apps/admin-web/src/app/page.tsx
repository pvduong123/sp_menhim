import { AppShell } from '../components/AppShell';
import { DataTable } from '../components/DataTable';
import { JobProgress } from '../components/JobProgress';
import { ReadinessChecklist } from '../components/ReadinessChecklist';
import { StatusBadge } from '../components/StatusBadge';

const productRows = [
  {
    name: 'Combo khung treo decor phong cach toi gian',
    source: 'Shopee reference',
    target: 'Default Shopee Shop',
    price: '129.000 VND',
    status: 'REVIEW_REQUIRED',
    readiness: 'FAILED',
  },
  {
    name: 'Bo hop dung phu kien ban lam viec',
    source: 'Manual',
    target: 'Default Shopee Shop',
    price: '89.000 VND',
    status: 'READY',
    readiness: 'PASSED',
  },
  {
    name: 'Den led chup anh san pham mini',
    source: 'Shopee Open Platform',
    target: 'Default Shopee Shop',
    price: '245.000 VND',
    status: 'PROCESSING',
    readiness: 'PENDING',
  },
];

export default function DashboardPage() {
  return (
    <AppShell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Operations Console</p>
          <h1>Shopee Product Publishing</h1>
        </div>
        <div className="heading-actions">
          <button className="button button-secondary">Import Shopee</button>
          <button className="button button-primary">Create Product</button>
        </div>
      </section>

      <section className="metric-grid">
        <article className="metric-card">
          <span>Total posts</span>
          <strong>128</strong>
          <small>24 imported this week</small>
        </article>
        <article className="metric-card">
          <span>Review required</span>
          <strong>17</strong>
          <small>Need image/content checks</small>
        </article>
        <article className="metric-card">
          <span>Ready to publish</span>
          <strong>36</strong>
          <small>Pass readiness checks</small>
        </article>
        <article className="metric-card">
          <span>Job failures</span>
          <strong>3</strong>
          <small>Import or publish errors</small>
        </article>
      </section>

      <section className="content-grid">
        <div className="panel panel-wide">
          <div className="panel-header">
            <div>
              <h2>Product Posts</h2>
              <p>Drafts, review queue, and publishing status.</p>
            </div>
            <input className="search-input" placeholder="Search product..." />
          </div>
          <DataTable
            columns={['Product', 'Source', 'Target shop', 'Price', 'Status', 'Readiness']}
            rows={productRows.map((row) => [
              row.name,
              row.source,
              row.target,
              row.price,
              <StatusBadge key={`${row.name}-status`} status={row.status} />,
              <StatusBadge key={`${row.name}-ready`} status={row.readiness} />,
            ])}
          />
        </div>

        <div className="panel">
          <div className="panel-header compact">
            <h2>Publishing Gate</h2>
          </div>
          <ReadinessChecklist
            items={[
              { label: 'Target shop selected', checked: true },
              { label: 'Shopee shop authorized', checked: true },
              { label: 'Final images processed', checked: false },
              { label: 'Category and attributes mapped', checked: false },
            ]}
          />
        </div>

        <div className="panel">
          <div className="panel-header compact">
            <h2>Recent Jobs</h2>
          </div>
          <JobProgress title="Shopee import" status="RUNNING" progress={64} />
          <JobProgress title="Image processing" status="QUEUED" progress={0} />
          <JobProgress title="Single publish" status="FAILED" progress={100} />
        </div>
      </section>
    </AppShell>
  );
}
