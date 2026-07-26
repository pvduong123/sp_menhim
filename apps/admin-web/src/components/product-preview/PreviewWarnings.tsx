import type { PreviewWarning } from '@workspace/shared-types';

export function PreviewWarnings({ warnings }: { warnings: PreviewWarning[] }) {
  if (!warnings.length) return <p className="preview-ok">Không có cảnh báo payload.</p>;
  return (
    <div className="preview-warning-list">
      {warnings.map((warning) => (
        <article className={`preview-warning ${warning.severity.toLowerCase()}`} key={`${warning.code}-${warning.field}`}>
          <strong>{warning.severity} · {warning.code}</strong>
          <p>{warning.message}</p>
          <small>Field: {warning.field}</small>
        </article>
      ))}
    </div>
  );
}
