export const queueNames = {
  shopeeImport: 'shopee-import',
  imageProcessing: 'image-processing',
  contentTransform: 'content-transform',
  readinessCheck: 'readiness-check',
  shopeePublish: 'shopee-publish',
  bulkProductUpdate: 'bulk-product-update',
} as const;

export const storageBuckets = {
  originals: 'originals',
  processed: 'processed',
  final: 'final',
  logos: 'logos',
  frames: 'frames',
} as const;

export const defaultPagination = {
  page: 1,
  pageSize: 20,
  maxPageSize: 100,
} as const;
