import type { ShopeePublishPreview } from '@workspace/shared-types';
import { AuthenticatedImage } from './AuthenticatedImage';

const money = (value: number) => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format(value);

export function ShopeeProductPreview({
  preview,
  viewport,
}: {
  preview: ShopeePublishPreview;
  viewport: 'desktop' | 'mobile';
}) {
  const { display } = preview;
  const shownPrice = display.priceRange
    ? `${money(display.priceRange.min)} – ${money(display.priceRange.max)}`
    : money(display.price);

  return (
    <div className={`shopee-preview ${viewport}`}>
      <div className="marketplace-product">
        <section className="preview-gallery">
          <div className="preview-main-image">
            <AuthenticatedImage path={display.images[0]?.url} alt={display.title} />
          </div>
          <div className="preview-thumbnails">
            {display.images.map((image, index) => (
              <div className="preview-thumbnail" key={image.id}>
                <AuthenticatedImage path={image.url} alt={`${display.title} ${index + 1}`} />
              </div>
            ))}
          </div>
        </section>
        <section className="preview-summary">
          <p className="preview-shop">{preview.targetShop.name || 'Chưa chọn shop đích'}</p>
          <h1>{display.title || 'Sản phẩm chưa có tên'}</h1>
          <div className="preview-rating">Chưa có đánh giá · Preview trước publish</div>
          <div className="preview-price">{shownPrice}</div>
          <dl>
            <div><dt>Kho</dt><dd>{display.stock}</dd></div>
            <div><dt>Danh mục</dt><dd>{display.categoryId || 'Chưa chọn'}</dd></div>
          </dl>
          {display.variants.length > 0 && (
            <div className="preview-variants">
              <span>Phân loại</span>
              <div>
                {display.variants.map((variant) => (
                  <button type="button" disabled={variant.stock === 0} key={variant.id}>
                    {variant.name} · {money(variant.price)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button className="preview-buy-button" type="button" disabled>Mua ngay (preview)</button>
        </section>
      </div>
      <section className="preview-description">
        <h2>MÔ TẢ SẢN PHẨM</h2>
        <div>{display.description || 'Chưa có mô tả.'}</div>
      </section>
      {display.attributes.length > 0 && (
        <section className="preview-description">
          <h2>CHI TIẾT SẢN PHẨM</h2>
          <dl>
            {display.attributes.map((attribute) => (
              <div key={`${attribute.name}-${attribute.shopeeAttributeId}`}>
                <dt>{attribute.name}</dt>
                <dd>{JSON.stringify(attribute.value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
