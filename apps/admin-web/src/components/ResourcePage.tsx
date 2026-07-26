'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { DataTable } from './DataTable';
import { StatusBadge } from './StatusBadge';

interface ResourcePageProps {
  title: string;
  endpoint: string;
  columns: Array<{ key: string; label: string }>;
  createFields?: Array<{ key: string; label: string; type?: string; required?: boolean }>;
  detailHrefBase?: string;
  detailLinkKey?: string;
  pagination?: { pageSize?: number };
  rowActions?: {
    editHrefBase: string;
    editPathSuffix?: string;
    previewHrefBase: string;
    previewUrlKey?: string;
  };
}

export function ResourcePage({
  title,
  endpoint,
  columns,
  createFields = [],
  detailHrefBase,
  detailLinkKey,
  pagination,
  rowActions,
}: ResourcePageProps) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const pageSize = pagination?.pageSize ?? 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const separator = endpoint.includes('?') ? '&' : '?';
      const requestEndpoint = pagination
        ? `${endpoint}${separator}page=${page}&pageSize=${pageSize}`
        : endpoint;
      const result = await api<{
        items: Array<Record<string, unknown>>;
        total?: number;
      }>(requestEndpoint);
      setItems(result.items);
      setTotal(result.total ?? result.items.length);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, pageSize, pagination]);

  useEffect(() => void load(), [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(
      createFields.map((field) => [field.key, form.get(field.key)]).filter(([, value]) => value !== ''),
    );
    try {
      await api(endpoint.split('?')[0], { method: 'POST', body: JSON.stringify(body) });
      event.currentTarget.reset();
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <>
      <section className="page-heading">
        <div><p className="eyebrow">Management</p><h1>{title}</h1></div>
      </section>
      {error && <div className="panel"><p>{error}</p></div>}
      {createFields.length > 0 && (
        <form className="panel resource-create-form" onSubmit={create}>
          <div className="panel-header compact"><h2>Create</h2></div>
          <div className="heading-actions">
            {createFields.map((field) => (
              <input
                className="search-input"
                key={field.key}
                name={field.key}
                placeholder={field.label}
                type={field.type ?? 'text'}
                required={field.required}
              />
            ))}
            <button className="button button-primary">Save</button>
          </div>
        </form>
      )}
      <section className="panel panel-wide">
        {loading ? <p>Loading…</p> : (
          <DataTable
            columns={[
              ...columns.map((column) => column.label),
              ...(rowActions ? ['Action'] : []),
            ]}
            stickyLastColumn={Boolean(rowActions)}
            rows={items.map((item) =>
              [
                ...columns.map((column) => {
                const value = item[column.key];
                if (column.key.toLowerCase().includes('status')) return <StatusBadge status={String(value)} />;
                if (column.key === detailLinkKey && detailHrefBase) {
                  return (
                    <a className="table-link" href={`${detailHrefBase}/${String(item.id)}`}>
                      {String(value ?? '—')}
                    </a>
                  );
                }
                if (typeof value === 'object') return JSON.stringify(value);
                return String(value ?? '—');
                }),
                ...(rowActions ? [(
                  <div className="table-actions">
                    <a
                      className="button button-secondary button-small"
                      href={`${rowActions.editHrefBase}/${String(item.id)}${rowActions.editPathSuffix ?? ''}`}
                    >
                      Edit
                    </a>
                    <a
                      className="button button-primary button-small"
                      href={
                        (rowActions.previewUrlKey && item[rowActions.previewUrlKey])
                          ? String(item[rowActions.previewUrlKey])
                          : `${rowActions.previewHrefBase}/${String(item.id)}`
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Preview
                    </a>
                  </div>
                )] : []),
              ],
            )}
          />
        )}
        {!loading && pagination && (
          <nav className="pagination" aria-label={`${title} pagination`}>
            <p>
              Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–
              {Math.min(page * pageSize, total)} of {total}
            </p>
            <div className="pagination-controls">
              <button
                className="button button-secondary button-small"
                type="button"
                disabled={page === 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                className="button button-secondary button-small"
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </section>
    </>
  );
}
