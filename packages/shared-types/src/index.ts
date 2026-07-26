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

export type PreviewWarningSeverity = 'ERROR' | 'WARNING' | 'INFO';

export interface PreviewWarning {
  code: string;
  field: string;
  severity: PreviewWarningSeverity;
  message: string;
}

export interface ShopeePublishPayload {
  original_price: number;
  description: string;
  item_name: string;
  category_id: number;
  weight: number;
  item_status: 'NORMAL';
  image: { image_id_list?: string[]; storage_key_list?: string[] };
  stock?: number;
  attribute_list: Array<{
    attribute_id: number;
    attribute_value_list: unknown[];
  }>;
  model?: Array<{
    model_sku?: string | null;
    original_price: number;
    stock_info: Array<{ seller_stock: Array<{ stock: number }> }>;
    model_tier_index: number[];
  }>;
}

export interface ShopeePublishSource {
  id: string;
  title: string;
  description?: string | null;
  categoryId?: string | null;
  price?: number | string | { toString(): string } | null;
  stock: number;
  images: Array<{
    id: string;
    finalStorageKey?: string | null;
    sortOrder: number;
    width?: number | null;
    height?: number | null;
  }>;
  variants: Array<{
    id?: string;
    name: string;
    sku?: string | null;
    price?: number | string | { toString(): string } | null;
    stock: number;
  }>;
  attributes: Array<{
    id?: string;
    attributeName: string;
    shopeeAttributeId?: string | null;
    valueJson: unknown;
  }>;
}

export interface PreviewReadinessCheck {
  code: string;
  passed: boolean;
  message: string;
}

export interface ShopeePublishPreview {
  productPostId: string;
  generatedAt: string;
  sourceUpdatedAt: string;
  targetShop: {
    id?: string;
    name?: string;
    shopeeShopId?: string;
    authorizationStatus: string;
  };
  display: {
    title: string;
    description: string;
    price: number;
    priceRange?: { min: number; max: number };
    stock: number;
    images: Array<{
      id: string;
      url?: string;
      width?: number | null;
      height?: number | null;
    }>;
    variants: Array<{
      id?: string;
      name: string;
      sku?: string | null;
      price: number;
      stock: number;
    }>;
    attributes: Array<{
      name: string;
      shopeeAttributeId?: string | null;
      value: unknown;
    }>;
    categoryId?: string | null;
  };
  payload: ShopeePublishPayload;
  readiness: {
    status: ReadinessStatus;
    checks: PreviewReadinessCheck[];
  };
  warnings: PreviewWarning[];
}

function numeric(value: ShopeePublishSource['price']) {
  return value === null || value === undefined ? 0 : Number(value.toString());
}

export function buildShopeePublishPayload(source: ShopeePublishSource): {
  payload: ShopeePublishPayload;
  warnings: PreviewWarning[];
} {
  const warnings: PreviewWarning[] = [];
  const price = numeric(source.price);
  const categoryId = Number(source.categoryId);
  const finalImages = [...source.images]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((image) => Boolean(image.finalStorageKey));

  const addWarning = (
    code: string,
    field: string,
    severity: PreviewWarningSeverity,
    message: string,
  ) => warnings.push({ code, field, severity, message });

  if (!source.title.trim()) addWarning('TITLE_REQUIRED', 'title', 'ERROR', 'Tên sản phẩm là bắt buộc.');
  if (source.title.length > 120) addWarning('TITLE_TOO_LONG', 'title', 'WARNING', 'Tên sản phẩm dài hơn 120 ký tự.');
  if (!source.description?.trim()) addWarning('DESCRIPTION_REQUIRED', 'description', 'ERROR', 'Mô tả sản phẩm là bắt buộc.');
  if (!(price > 0)) addWarning('PRICE_INVALID', 'price', 'ERROR', 'Giá phải lớn hơn 0.');
  if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
    addWarning('CATEGORY_INVALID', 'categoryId', 'ERROR', 'Shopee category ID phải là số nguyên dương.');
  }
  if (!source.images.length) addWarning('IMAGE_REQUIRED', 'images', 'ERROR', 'Cần ít nhất một ảnh sản phẩm.');
  if (finalImages.length !== source.images.length) {
    addWarning('FINAL_IMAGE_MISSING', 'images', 'ERROR', 'Tất cả ảnh phải có phiên bản final trước khi publish.');
  }

  const skus = source.variants.map((variant) => variant.sku?.trim()).filter(Boolean) as string[];
  if (new Set(skus).size !== skus.length) addWarning('SKU_DUPLICATED', 'variants', 'ERROR', 'SKU của biến thể bị trùng.');

  source.variants.forEach((variant, index) => {
    if (!(numeric(variant.price ?? source.price) > 0)) {
      addWarning('VARIANT_PRICE_INVALID', `variants.${index}.price`, 'ERROR', `Giá biến thể "${variant.name}" không hợp lệ.`);
    }
    if (variant.stock < 0) addWarning('VARIANT_STOCK_INVALID', `variants.${index}.stock`, 'ERROR', 'Tồn kho biến thể không được âm.');
  });

  source.attributes.forEach((attribute, index) => {
    if (!attribute.shopeeAttributeId || !Number.isSafeInteger(Number(attribute.shopeeAttributeId))) {
      addWarning('ATTRIBUTE_NOT_MAPPED', `attributes.${index}`, 'WARNING', `Thuộc tính "${attribute.attributeName}" chưa map Shopee ID hợp lệ.`);
    }
  });

  addWarning('DEFAULT_WEIGHT_USED', 'weight', 'WARNING', 'Payload đang dùng trọng lượng mặc định 0,1 kg; cần xác nhận trước khi publish.');

  const payload: ShopeePublishPayload = {
    original_price: price,
    description: source.description ?? '',
    item_name: source.title,
    category_id: Number.isFinite(categoryId) ? categoryId : 0,
    weight: 0.1,
    item_status: 'NORMAL',
    image: { storage_key_list: finalImages.map((image) => image.finalStorageKey!) },
    stock: source.variants.length ? undefined : source.stock,
    attribute_list: source.attributes
      .filter((attribute) => attribute.shopeeAttributeId && Number.isFinite(Number(attribute.shopeeAttributeId)))
      .map((attribute) => ({
        attribute_id: Number(attribute.shopeeAttributeId),
        attribute_value_list: Array.isArray(attribute.valueJson) ? attribute.valueJson : [attribute.valueJson],
      })),
    model: source.variants.length
      ? source.variants.map((variant) => ({
          model_sku: variant.sku,
          original_price: numeric(variant.price ?? source.price),
          stock_info: [{ seller_stock: [{ stock: variant.stock }] }],
          model_tier_index: [],
        }))
      : undefined,
  };

  if (source.variants.length) {
    addWarning('VARIANT_TIER_MAPPING_REQUIRED', 'variants', 'WARNING', 'Cần xác nhận model tier index với danh mục Shopee.');
  }
  return { payload, warnings };
}
