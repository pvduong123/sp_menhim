'use client';

import type { ShopeePublishPreview } from '@workspace/shared-types';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '../../../../components/AppShell';
import { PreviewWarnings } from '../../../../components/product-preview/PreviewWarnings';
import { ShopeeProductPreview } from '../../../../components/product-preview/ShopeeProductPreview';
import { StatusBadge } from '../../../../components/StatusBadge';
import { api } from '../../../../lib/api';

type Tab = 'preview' | 'payload';
type PublishResult = { queued: boolean; publishJobId?: string; code?: string; message?: string };

export default function ProductPublishPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [preview, setPreview] = useState<ShopeePublishPreview | null>(null);
  const [tab, setTab] = useState<Tab>('preview');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState('');

  const load = () => {
    setError('');
    api<ShopeePublishPreview>(`/product-posts/${id}/publish-preview`)
      .then(setPreview)
      .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)));
  };

  useEffect(load, [id]);

  const errors = useMemo(
    () => preview?.warnings.filter((warning) => warning.severity === 'ERROR') ?? [],
    [preview],
  );
  const canPublish = preview?.readiness.status === 'PASSED' && errors.length === 0 && !publishing;

  async function publish() {
    if (!preview || !canPublish) return;
    const summary = [
      `Shop: ${preview.targetShop.name || '—'}`,
      `Ảnh: ${preview.display.images.length}`,
      `Biến thể: ${preview.display.variants.length}`,
      `Tổng tồn: ${preview.display.stock}`,
      `Cảnh báo: ${preview.warnings.length}`,
    ].join('\n');
    if (!window.confirm(`Xác nhận publish đúng dữ liệu vừa preview?\n\n${summary}`)) return;
    setPublishing(true);
    setResult('');
    try {
      const response = await api<PublishResult>(`/product-posts/${id}/publish`, {
        method: 'POST',
        body: JSON.stringify({ sourceUpdatedAt: preview.sourceUpdatedAt }),
      });
      if (!response.queued) throw new Error(response.message || response.code || 'Không thể queue publish');
      setResult(`Đã tạo publish job ${response.publishJobId}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setPublishing(false);
    }
  }

  return (
    <AppShell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Product Post / Publish Preview</p>
          <h1>{preview?.display.title || 'Preview sản phẩm'}</h1>
          {preview && <p>Sinh lúc {new Date(preview.generatedAt).toLocaleString('vi-VN')}</p>}
        </div>
        <div className="heading-actions">
          <a className="button button-secondary" href={`/products/${id}`}>Quay lại</a>
          <button className="button button-secondary" type="button" onClick={load}>Refresh preview</button>
          <button className="button button-primary" type="button" disabled={!canPublish} onClick={publish}>
            {publishing ? 'Đang xử lý…' : 'Xác nhận & Publish'}
          </button>
        </div>
      </section>

      {error && <section className="panel"><p className="detail-error">{error}</p></section>}
      {result && <section className="panel"><p className="form-message">{result}</p></section>}
      {!preview ? <section className="panel"><p>Đang tạo preview…</p></section> : (
        <>
          <section className="detail-status-grid">
            <article className="metric-card"><span>Readiness</span><StatusBadge status={preview.readiness.status} /></article>
            <article className="metric-card"><span>Shopee auth</span><StatusBadge status={preview.targetShop.authorizationStatus} /></article>
            <article className="metric-card"><span>Blocking errors</span><strong>{errors.length}</strong></article>
            <article className="metric-card"><span>Warnings</span><strong>{preview.warnings.length}</strong></article>
          </section>

          <section className="preview-toolbar panel">
            <div className="preview-tabs">
              <button className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>Shopee Preview</button>
              <button className={tab === 'payload' ? 'active' : ''} onClick={() => setTab('payload')}>Publish Data</button>
            </div>
            {tab === 'preview' && (
              <div className="preview-tabs">
                <button className={viewport === 'desktop' ? 'active' : ''} onClick={() => setViewport('desktop')}>Desktop</button>
                <button className={viewport === 'mobile' ? 'active' : ''} onClick={() => setViewport('mobile')}>Mobile</button>
              </div>
            )}
          </section>

          {tab === 'preview'
            ? <ShopeeProductPreview preview={preview} viewport={viewport} />
            : <section className="panel"><pre className="json-viewer">{JSON.stringify(preview.payload, null, 2)}</pre></section>}

          <section className="detail-layout preview-review">
            <article className="panel">
              <div className="panel-header compact"><h2>Cảnh báo payload</h2></div>
              <PreviewWarnings warnings={preview.warnings} />
            </article>
            <article className="panel">
              <div className="panel-header compact"><h2>Readiness checklist</h2></div>
              <ul className="checklist">
                {preview.readiness.checks.map((check) => (
                  <li className={check.passed ? 'checked' : ''} key={check.code}>
                    <span>{check.passed ? '✓' : '!'}</span>{check.message}
                  </li>
                ))}
              </ul>
            </article>
          </section>
        </>
      )}
    </AppShell>
  );
}
