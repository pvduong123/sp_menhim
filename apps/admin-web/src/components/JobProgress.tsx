import { StatusBadge } from './StatusBadge';

export function JobProgress({
  title,
  status,
  progress,
}: Readonly<{ title: string; status: string; progress: number }>) {
  return (
    <div className="job-progress">
      <div className="job-progress-title">
        <span>{title}</span>
        <StatusBadge status={status} />
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
