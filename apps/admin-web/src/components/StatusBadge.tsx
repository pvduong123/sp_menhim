const toneByStatus: Record<string, string> = {
  READY: 'success',
  PASSED: 'success',
  PUBLISHED: 'success',
  REVIEW_REQUIRED: 'warning',
  PENDING: 'warning',
  PROCESSING: 'info',
  RUNNING: 'info',
  QUEUED: 'neutral',
  FAILED: 'danger',
};

export function StatusBadge({ status }: Readonly<{ status: string }>) {
  return <span className={`status-badge ${toneByStatus[status] ?? 'neutral'}`}>{status}</span>;
}
