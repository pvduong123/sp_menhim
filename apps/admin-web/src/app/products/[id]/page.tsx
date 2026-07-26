'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from '../../../components/AppShell';
import { ReadinessChecklist } from '../../../components/ReadinessChecklist';
import { StatusBadge } from '../../../components/StatusBadge';
import { api } from '../../../lib/api';

interface ProductImage {
  id: string;
  originalUrl?: string | null;
  originalStorageKey?: string | null;
  processedStorageKey?: string | null;
  finalStorageKey?: string | null;
  sortOrder: number;
  width?: number | null;
  height?: number | null;
  status: string;
  processingError?: string | null;
}

interface ProductVariant {
  id: string;
  name: string;
  sku?: string | null;
  price?: string | number | null;
  stock: number;
  shopeeModelId?: string | null;
}

interface ProductAttribute {
  id: string;
  attributeName: string;
  shopeeAttributeId?: string | null;
  valueJson: unknown;
}

interface ProductPost {
  id: string;
  title: string;
  normalizedTitle?: string | null;
  description?: string | null;
  sourcePlatform: string;
  sourceShopId?: string | null;
  sourceShopName?: string | null;
  sourceProductId?: string | null;
  sourceUrl?: string | null;
  categoryId?: string | null;
  price?: string | number | null;
  currency: string;
  stock: number;
  status: string;
  reviewStatus: string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  reviewedBy?: { fullName: string; email: string } | null;
  importOrigin: string;
  requiresTargetShopTransform: boolean;
  imageTransformStatus: string;
  contentTransformStatus: string;
  readinessStatus: string;
  readinessErrorsJson?: unknown;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  targetShop?: {
    id: string;
    name: string;
    internalCode: string;
    shopeeShops?: Array<{ id: string; name?: string | null; shopeeShopId: string; status: string }>;
  } | null;
  images: ProductImage[];
  variants: ProductVariant[];
  attributes: ProductAttribute[];
  readinessChecks: Array<{ id: string; checkCode: string; status: string; message?: string | null }>;
  revisions: Array<{ id: string; version: number; createdAt: string }>;
  rawSnapshot?: { id: string; sourceUrl: string; fetchedAt: string; payloadJson: unknown } | null;
}

function formatDate(value?: string | null) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}

function formatMoney(value?: string | number | null, currency = 'VND') {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency }).format(Number(value));
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="detail-field">
      <span>{label}</span>
      <strong>{value ?? '—'}</strong>
    </div>
  );
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const [post, setPost] = useState<ProductPost | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<ProductPost>(`/product-posts/${params.id}`)
      .then(setPost)
      .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)));
  }, [params.id]);

  return (
    <AppShell>
      {error && <section className="panel"><p>{error}</p></section>}
      {!post ? (
        <section className="panel"><p>Loading product details…</p></section>
      ) : (
        <>
          <section className="page-heading">
            <div>
              <p className="eyebrow">Product Post / {post.id}</p>
              <h1>{post.title}</h1>
            </div>
            <div className="heading-actions">
              <a className="button button-secondary" href="/products">Back to list</a>
              <a className="button button-primary" href={`/products/${post.id}/preview`}>Preview on Shopee</a>
              <a className="button button-primary" href={`/products/${post.id}/edit`}>Edit</a>
              {post.sourceUrl && (
                <a className="button button-secondary" href={post.sourceUrl} target="_blank" rel="noreferrer">
                  Open source
                </a>
              )}
              <StatusBadge status={post.status} />
            </div>
          </section>

          <section className="detail-status-grid">
            <article className="metric-card"><span>Lifecycle</span><StatusBadge status={post.status} /></article>
            <article className="metric-card"><span>Review</span><StatusBadge status={post.reviewStatus} /></article>
            <article className="metric-card"><span>Readiness</span><StatusBadge status={post.readinessStatus} /></article>
            <article className="metric-card"><span>Images</span><StatusBadge status={post.imageTransformStatus} /></article>
          </section>

          <section className="detail-layout">
            <div className="detail-main">
              <article className="panel">
                <div className="panel-header compact"><h2>Product information</h2></div>
                <div className="detail-fields">
                  <Field label="Price" value={formatMoney(post.price, post.currency)} />
                  <Field label="Stock" value={post.stock} />
                  <Field label="Currency" value={post.currency} />
                  <Field label="Category ID" value={post.categoryId || '—'} />
                  <Field label="Target shop" value={post.targetShop?.name || '—'} />
                  <Field label="Shop code" value={post.targetShop?.internalCode || '—'} />
                </div>
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>Description</h2></div>
                <div className="product-description">{post.description || 'No description.'}</div>
              </article>

              <article className="panel">
                <div className="panel-header compact">
                  <div><h2>Product images</h2><p>{post.images.length} images</p></div>
                </div>
                {post.images.length === 0 ? <p>No images.</p> : (
                  <div className="image-gallery">
                    {post.images.map((image) => (
                      <figure className="product-image-card" key={image.id}>
                        {image.originalUrl ? (
                          <img src={image.originalUrl} alt={`${post.title} ${image.sortOrder + 1}`} />
                        ) : <div className="image-placeholder">No preview</div>}
                        <figcaption>
                          <StatusBadge status={image.status} />
                          <small>#{image.sortOrder + 1} · {image.width || '?'}×{image.height || '?'}</small>
                          <small>Final: {image.finalStorageKey || '—'}</small>
                          {image.processingError && <small className="detail-error">{image.processingError}</small>}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>Variants</h2></div>
                {post.variants.length === 0 ? <p>No variants.</p> : (
                  <div className="table-wrap">
                    <table className="data-table detail-table">
                      <thead><tr><th>Name</th><th>SKU</th><th>Price</th><th>Stock</th><th>Shopee model</th></tr></thead>
                      <tbody>{post.variants.map((variant) => (
                        <tr key={variant.id}>
                          <td>{variant.name}</td><td>{variant.sku || '—'}</td>
                          <td>{formatMoney(variant.price ?? post.price, post.currency)}</td>
                          <td>{variant.stock}</td><td>{variant.shopeeModelId || '—'}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>Attributes</h2></div>
                {post.attributes.length === 0 ? <p>No attributes.</p> : (
                  <div className="detail-list">
                    {post.attributes.map((attribute) => (
                      <div className="detail-list-row" key={attribute.id}>
                        <strong>{attribute.attributeName}</strong>
                        <code>{JSON.stringify(attribute.valueJson)}</code>
                        <small>{attribute.shopeeAttributeId || 'Not mapped to Shopee'}</small>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              {post.rawSnapshot && (
                <details className="panel">
                  <summary>Raw source snapshot</summary>
                  <div className="detail-fields snapshot-meta">
                    <Field label="Fetched at" value={formatDate(post.rawSnapshot.fetchedAt)} />
                    <Field label="Source URL" value={post.rawSnapshot.sourceUrl} />
                  </div>
                  <pre className="json-viewer">{JSON.stringify(post.rawSnapshot.payloadJson, null, 2)}</pre>
                </details>
              )}
            </div>

            <aside className="detail-sidebar">
              <article className="panel">
                <div className="panel-header compact"><h2>Source</h2></div>
                <div className="detail-fields single-column">
                  <Field label="Platform" value={post.sourcePlatform} />
                  <Field label="Import origin" value={post.importOrigin} />
                  <Field label="Source shop" value={post.sourceShopName || post.sourceShopId || '—'} />
                  <Field label="Source product ID" value={post.sourceProductId || '—'} />
                </div>
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>Readiness checks</h2></div>
                <ReadinessChecklist items={post.readinessChecks.map((check) => ({
                  label: `${check.checkCode}: ${check.message || ''}`,
                  checked: check.status === 'PASSED',
                }))} />
                {post.readinessChecks.length === 0 && <p>Checks have not been run.</p>}
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>Review</h2></div>
                <div className="detail-fields single-column">
                  <Field label="Status" value={<StatusBadge status={post.reviewStatus} />} />
                  <Field label="Reviewer" value={post.reviewedBy?.fullName || '—'} />
                  <Field label="Reviewed at" value={formatDate(post.reviewedAt)} />
                  <Field label="Note" value={post.reviewNote || '—'} />
                </div>
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>Processing</h2></div>
                <div className="detail-fields single-column">
                  <Field label="Content transform" value={<StatusBadge status={post.contentTransformStatus} />} />
                  <Field label="Image transform" value={<StatusBadge status={post.imageTransformStatus} />} />
                  <Field label="Requires shop transform" value={post.requiresTargetShopTransform ? 'Yes' : 'No'} />
                </div>
              </article>

              <article className="panel">
                <div className="panel-header compact"><h2>History</h2></div>
                <div className="detail-fields single-column">
                  <Field label="Created" value={formatDate(post.createdAt)} />
                  <Field label="Updated" value={formatDate(post.updatedAt)} />
                  <Field label="Archived" value={formatDate(post.archivedAt)} />
                  <Field label="Revisions" value={post.revisions.length} />
                </div>
                {post.revisions.map((revision) => (
                  <div className="revision-row" key={revision.id}>
                    <strong>Version {revision.version}</strong>
                    <small>{formatDate(revision.createdAt)}</small>
                  </div>
                ))}
              </article>
            </aside>
          </section>
        </>
      )}
    </AppShell>
  );
}
