'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '../../../../components/AppShell';
import { api } from '../../../../lib/api';

interface EditableProductPost {
  id: string;
  title: string;
  description?: string | null;
  targetShopId?: string | null;
  price?: string | number | null;
  stock: number;
  categoryId?: string | null;
}

export default function EditProductPostPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [post, setPost] = useState<EditableProductPost | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<EditableProductPost>(`/product-posts/${params.id}`)
      .then(setPost)
      .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)));
  }, [params.id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const form = new FormData(event.currentTarget);
    const optionalText = (key: string) => {
      const value = String(form.get(key) ?? '').trim();
      return value || undefined;
    };

    try {
      await api(`/product-posts/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: String(form.get('title') ?? '').trim(),
          description: optionalText('description'),
          targetShopId: optionalText('targetShopId'),
          categoryId: optionalText('categoryId'),
          price: form.get('price') === '' ? undefined : Number(form.get('price')),
          stock: Number(form.get('stock')),
        }),
      });
      router.push(`/products/${params.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Product Post / Edit</p>
          <h1>{post?.title ?? 'Edit product post'}</h1>
        </div>
        <div className="heading-actions">
          <a className="button button-secondary" href={`/products/${params.id}`}>Cancel</a>
        </div>
      </section>

      {error && <section className="panel"><p className="detail-error">{error}</p></section>}
      {!post ? (
        <section className="panel"><p>Loading product post…</p></section>
      ) : (
        <form className="panel edit-form" onSubmit={save}>
          <div className="panel-header compact">
            <div>
              <h2>Product information</h2>
              <p>Saving changes resets this post to Draft and Pending review.</p>
            </div>
          </div>
          <div className="form-grid">
            <label className="form-field full-width">
              <span>Product title</span>
              <input name="title" defaultValue={post.title} required />
            </label>
            <label className="form-field full-width">
              <span>Description</span>
              <textarea name="description" defaultValue={post.description ?? ''} />
            </label>
            <label className="form-field">
              <span>Target shop ID</span>
              <input name="targetShopId" defaultValue={post.targetShopId ?? ''} />
            </label>
            <label className="form-field">
              <span>Category ID</span>
              <input name="categoryId" defaultValue={post.categoryId ?? ''} />
            </label>
            <label className="form-field">
              <span>Price</span>
              <input name="price" type="number" min="0" step="0.01" defaultValue={post.price ?? ''} />
            </label>
            <label className="form-field">
              <span>Stock</span>
              <input name="stock" type="number" min="0" step="1" defaultValue={post.stock} required />
            </label>
          </div>
          <div className="heading-actions">
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <a className="button button-secondary" href={`/products/${params.id}`}>Cancel</a>
          </div>
        </form>
      )}
    </AppShell>
  );
}
