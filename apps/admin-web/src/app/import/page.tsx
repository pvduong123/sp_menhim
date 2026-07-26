'use client';

import { FormEvent, useState } from 'react';
import { AppShell } from '../../components/AppShell';
import { api } from '../../lib/api';

export default function ImportPage() {
  const [result, setResult] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const response = await api<{ importJobId: string }>('/shopee/imports/shop', {
        method: 'POST',
        body: JSON.stringify({
          sourceUrl: form.get('sourceUrl'),
          sourceShopId: form.get('sourceShopId') || undefined,
          targetShopId: form.get('targetShopId'),
        }),
      });
      setResult(`Queued import job ${response.importJobId}`);
    } catch (reason) {
      setResult(reason instanceof Error ? reason.message : String(reason));
    }
  }
  return (
    <AppShell>
      <section className="page-heading"><div><p className="eyebrow">Shopee</p><h1>Import products</h1></div></section>
      <form className="panel import-form" onSubmit={submit}>
        <input className="search-input" name="sourceUrl" placeholder="Shop URL or shop_id" required />
        <input className="search-input" name="sourceShopId" placeholder="Source shop ID (optional)" />
        <input className="search-input" name="targetShopId" placeholder="Target shop ID" required />
        <button className="button button-primary">Start import</button>
        {result && <p>{result}</p>}
      </form>
    </AppShell>
  );
}
