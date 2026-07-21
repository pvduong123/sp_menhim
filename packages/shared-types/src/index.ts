export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';
export type ProductPostStatus =
  | 'DRAFT'
  | 'PROCESSING'
  | 'REVIEW_REQUIRED'
  | 'READY'
  | 'PUBLISHING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'ARCHIVED';

export type JobStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'SUCCEEDED'
  | 'PARTIALLY_SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED';

export type ReadinessStatus = 'PENDING' | 'PASSED' | 'FAILED';

export interface ApiErrorShape {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface DashboardSummary {
  totalPosts: number;
  reviewRequired: number;
  ready: number;
  publishing: number;
  failedJobs: number;
}
