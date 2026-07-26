'use client';

import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { DataTable } from '../components/DataTable';
import { StatusBadge } from '../components/StatusBadge';
import { api } from '../lib/api';

interface Post {
  id: string;
  title: string;
  sourcePlatform: string;
  price: string | null;
  status: string;
  reviewStatus: string;
  readinessStatus: string;
  targetShop?: { name: string } | null;
}

export default function DashboardPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api<{ items: Post[] }>('/product-posts?page=1&pageSize=100')
      .then((result) => setPosts(result.items))
      .catch((reason) => {
        if (String(reason).includes('401')) window.location.href = '/login';
        setError(reason instanceof Error ? reason.message : String(reason));
      });
  }, []);
  const metrics = useMemo(() => ({
    total: posts.length,
    review: posts.filter((post) => post.reviewStatus !== 'APPROVED').length,
    ready: posts.filter((post) => post.status === 'READY').length,
    failed: posts.filter((post) => post.status === 'FAILED').length,
  }), [posts]);

  return (
    <AppShell>
      <section className="page-heading">
        <div><p className="eyebrow">Operations Console</p><h1>Shopee Product Publishing</h1></div>
        <div className="heading-actions">
          <a className="button button-secondary" href="/import">Import Shopee</a>
          <a className="button button-primary" href="/products">Create Product</a>
        </div>
      </section>
      {error && <section className="panel"><p>{error}</p></section>}
      <section className="metric-grid">
        <article className="metric-card"><span>Total posts</span><strong>{metrics.total}</strong></article>
        <article className="metric-card"><span>Review required</span><strong>{metrics.review}</strong></article>
        <article className="metric-card"><span>Ready to publish</span><strong>{metrics.ready}</strong></article>
        <article className="metric-card"><span>Failed posts</span><strong>{metrics.failed}</strong></article>
      </section>
      <section className="content-grid">
        <div className="panel panel-wide">
          <div className="panel-header"><div><h2>Recent Product Posts</h2><p>Live API data.</p></div></div>
          <DataTable
            columns={['Product', 'Source', 'Target shop', 'Price', 'Status', 'Readiness']}
            rows={posts.slice(0, 20).map((post) => [
              post.title,
              post.sourcePlatform,
              post.targetShop?.name ?? '—',
              post.price ?? '—',
              <StatusBadge key={`${post.id}-status`} status={post.status} />,
              <StatusBadge key={`${post.id}-ready`} status={post.readinessStatus} />,
            ])}
          />
        </div>
      </section>
    </AppShell>
  );
}
