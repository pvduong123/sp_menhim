# Shopee Product Post Management - Requirement Analysis And Technical Spec

## 1. Muc tieu san pham

Xay dung he thong quan ly bai viet/san pham de dang len nen tang Shopee, tap trung vao cac viec lap lai cua seller/agency:

- Quan ly danh sach bai dang san pham tap trung.
- Copy/tham khao du lieu san pham cong khai tu shop bat ky tren Shopee de tao draft nhanh.
- Chinh sua noi dung, gia, ton kho, danh muc, thuoc tinh va hinh anh truoc khi dang.
- Xu ly hinh anh hang loat theo setting rieng.
- Thay logo, khung hinh va thong tin shop dich truoc khi bai dang duoc xem la san sang.
- Theo doi trang thai xu ly, import, dong bo va loi.

He thong nen duoc thiet ke nhu mot internal operations tool, khong phai landing page. Giao dien can uu tien toc do thao tac, bang du lieu ro rang, filter/search tot, thao tac hang loat va trang thai xu ly minh bach.

## 2. Ghi chu ve nguon tham khao

- Gentelella hien la admin dashboard template dung Vite, vanilla JavaScript va SCSS; co san cac man hinh auth, dashboard, forms, tables, dark mode, PWA va nhieu component phu hop admin/internal tool.
- Link shop Shopee duoc xem la nguon tham khao nghiep vu cho danh sach san pham cong khai. Chuc nang copy/crawl can duoc thiet ke can than ve dieu khoan su dung, rate limit, chong bot, quyen so huu noi dung va viec su dung hinh anh cua ben thu ba.
- Trong he thong nay, "copy bai viet" co nghia la tao du lieu tho/draft de bien tap lai, khong phai dang lai nguyen ban.

## 3. Phan tich yeu cau

### 3.1. Frontend

Yeu cau apply template Gentelella. Cach nen lam:

- Dung Gentelella lam admin shell: sidebar, top nav, layout, table, form, auth page, notification, modal.
- Khong sua truc tiep template qua nhieu; nen boc thanh layout/component rieng cua project.
- Giao dien chinh can co cac module:
  - Login.
  - Dashboard.
  - Product Posts.
  - Import From Shopee.
  - Image Processing Settings.
  - Import/Processing Jobs.
  - Users/Roles.
  - System Settings.

Neu bat dau nhanh, co the dung vanilla JS/Vite theo dung template. Neu san pham se lon va co nhieu state phuc tap, nen dung React/Next.js hoac Vue/Nuxt va port style/component tu Gentelella. Khuyen nghi thuc te: React + Vite/Next.js cho frontend app, Gentelella la UI theme/reference.

### 3.2. Backend

He thong co nhieu logic bat dong bo: import hang loat, xu ly anh, mapping category/attribute, retry loi, audit. Backend nen khong chi la CRUD API.

Khuyen nghi chinh:

- Language: TypeScript.
- Framework: NestJS.
- Database: PostgreSQL.
- ORM: Prisma hoac TypeORM. Khuyen nghi Prisma neu team can schema ro, migration de doc, toc do phat trien nhanh.
- Queue: Redis + BullMQ.
- Image processing: Sharp.
- Storage: S3-compatible object storage, vi du AWS S3, Cloudflare R2, MinIO cho local/dev.
- Browser automation/crawler worker neu that su can: Playwright, tach rieng thanh worker service.
- Auth: JWT access token + refresh token, bcrypt/argon2 hash password.
- API docs: OpenAPI/Swagger.

Ly do chon NestJS:

- Hop voi bai toan backend co module ro rang: auth, posts, imports, image settings, jobs, users.
- TypeScript giup dung chung type voi frontend.
- Co cau truc tot cho guard, pipe, validation, dependency injection, background jobs.
- De scale tu monolith modular sang tach worker/service rieng.

Lua chon thay the:

- Laravel: tot neu team PHP manh, admin/CRUD nhanh, queue va storage on dinh.
- Django/FastAPI: tot neu team Python manh, dac biet neu sau nay co AI/image enrichment. FastAPI nhe hon, Django day du hon.
- Go: tot cho performance, nhung chi phi xay admin/business logic ban dau cao hon.

Ket luan backend: voi yeu cau hien tai, nen chon NestJS + PostgreSQL + Redis/BullMQ + S3-compatible storage. Day la can bang tot giua toc do phat trien, maintainability va kha nang xu ly hang loat.

### 3.3. Lam ro chuc nang copy bai viet tu Shopee

Muc dich cua chuc nang nay la tang toc qua trinh tao bai viet product. He thong se lay mot phan du lieu cong khai cua san pham/shop nguon, luu thanh raw snapshot va tao product post o trang thai draft. Sau do user bat buoc review va thay doi thong tin rieng cua shop dich truoc khi bai viet co the chuyen sang `ready`.

Nguyen tac san pham:

- Du lieu import chi la du lieu tho/draft.
- Khong coi du lieu copy la ban dang cuoi cung.
- Khong cho publish/sync neu bai dang chua qua buoc transform/review bat buoc.
- Luon luu source shop/source URL/source snapshot de doi chieu va audit.
- Noi dung co nguy co vi pham ban quyen hoac khong phu hop phai duoc danh dau can review.

Du lieu co the copy de tao draft:

- Ten san pham.
- Mo ta san pham.
- Gia tham khao.
- Anh san pham goc de lam dau vao xu ly anh.
- Phan loai/bien the neu lay duoc.
- Thuoc tinh san pham neu lay duoc.
- Danh muc tham khao.
- Source shop name/source URL/source product id neu co.

Du lieu bat buoc thay doi theo shop dich:

- Logo shop tren anh.
- Khung hinh/frame hinh anh theo bo nhan dien cua shop dich.
- Watermark/text overlay neu shop dich yeu cau.
- Thong tin dia chi shop.
- Thong tin lien he/bao hanh/doi tra trong mo ta.
- Ten shop, slogan, footer mo ta hoac bat ky noi dung nhan dien shop nao.
- Cac thong tin khac gan voi shop nguon neu xuat hien trong title, description hoac image.

He thong nen co mot `target shop profile` de quan ly thong tin shop dich. Khi import, user phai chon shop dich. Worker se tao draft va gan co `requires_target_shop_transform = true` neu anh/noi dung chua duoc thay doi theo shop dich.

Dieu kien toi thieu de bai dang tu import Shopee duoc chuyen sang `ready`:

- Da chon target shop.
- Da apply image preset cua target shop hoac user xac nhan khong can.
- Khong con anh goc tu shop nguon duoc dung lam anh final neu setting yeu cau transform bat buoc.
- Dia chi/thong tin shop nguon trong mo ta da duoc thay bang thong tin shop dich.
- User da review va confirm ban nhap.
- System khong con validation error nghiem trong.

## 4. Pham vi chuc nang

### 4.1. MVP

MVP nen bao gom:

- Dang nhap/dang xuat.
- Quan ly user co role Admin/Operator/Viewer.
- Dashboard tong quan.
- CRUD bai dang san pham.
- Upload va quan ly anh san pham.
- Cau hinh preset xu ly anh.
- Apply preset cho mot bai dang hoac nhieu bai dang.
- Import san pham tu URL shop Shopee o che do job bat dong bo.
- Man hinh theo doi job import/xu ly anh.
- Luu snapshot du lieu goc sau import de doi chieu.
- Review/chinh sua truoc khi san pham duoc danh dau "ready".

### 4.2. Sau MVP

- Mapping danh muc/thuoc tinh Shopee nang cao.
- Rule engine de sua title/description/gia hang loat.
- Duplicate detection.
- Versioning bai dang.
- Workflow phe duyet.
- Ket noi Shopee Open Platform cho shop ma nguoi dung co quyen.
- Len lich dang/dong bo.
- Bao cao hieu qua noi dung.

## 5. User roles

- Admin:
  - Quan ly user, role, setting he thong.
  - Xem/sua/xoa tat ca bai dang va job.
- Operator:
  - Import, sua bai dang, xu ly anh, tao job.
  - Khong duoc sua system settings nhay cam.
- Viewer:
  - Chi xem dashboard, bai dang va trang thai job.

## 6. Trang thai chinh

### 6.1. Product post status

- draft: Moi tao hoac moi import.
- processing: Dang xu ly anh/noi dung.
- review_required: Can nguoi dung kiem tra.
- ready: San sang dang/dong bo.
- published: Da dang/dong bo thanh cong.
- failed: Co loi can xu ly.
- archived: Khong con su dung.

### 6.2. Job status

- queued.
- running.
- succeeded.
- partially_succeeded.
- failed.
- cancelled.

## 7. Man hinh frontend

### 7.1. Login

Yeu cau:

- Form email/password.
- Validate bat buoc.
- Hien loi sai thong tin dang nhap.
- Luu session an toan.
- Redirect ve dashboard sau login.

Sau MVP:

- Forgot password.
- 2FA.
- Login history.

### 7.2. Dashboard

Widgets:

- Tong so bai dang.
- Bai dang moi import trong ngay/tuan.
- So bai dang dang processing.
- So job loi.
- So bai dang ready.
- Bieu do import theo ngay.
- Danh sach job gan day.
- Danh sach bai dang can review.

### 7.3. Product Posts

Bang danh sach:

- Checkbox chon nhieu.
- Anh dai dien.
- Ten san pham.
- Shop nguon.
- Shop dich.
- Gia.
- Ton kho.
- Category.
- Status.
- Co can transform shop dich khong.
- Validation readiness.
- Ngay import/cap nhat.
- Trang thai anh.
- Action: view/edit/duplicate/archive.

Filter/search:

- Keyword.
- Status.
- Shop nguon.
- Shop dich.
- Category.
- Khoang ngay.
- Co/khong co loi.
- Con du lieu shop nguon.
- Chua apply image preset.

Bulk actions:

- Apply image preset.
- Gan/chuyen target shop.
- Replace shop address/contact text.
- Change status.
- Export CSV.
- Archive.
- Re-run processing.

Trang chi tiet/editor:

- Thong tin co ban: title, slug/internal SKU, description.
- Gia/ton kho.
- Category/attributes.
- Target shop profile: shop dich, dia chi, lien he, chinh sach, logo, image preset mac dinh.
- Anh san pham: upload, reorder, delete, replace, preview before/after.
- Du lieu goc import: readonly snapshot.
- Checklist readiness: da doi logo/khung hinh, da doi thong tin dia chi shop, da review noi dung, khong con validation error.
- Canh bao neu phat hien ten shop nguon/dia chi shop nguon trong description hoac anh final.
- Lich su thay doi/audit log.

### 7.4. Import From Shopee

Input:

- Shop URL, vi du `https://shopee.vn/hanzo2009`.
- Target shop bat buoc chon truoc khi import.
- Image preset mac dinh cua target shop.
- Gioi han so san pham import.
- Che do import:
  - Metadata only.
  - Metadata + images.
  - Metadata + images + auto apply target shop preset.
  - Re-import and update existing.
- Tuy chon duplicate:
  - Skip existing.
  - Create new copy.
  - Update draft only.
- Tuy chon transform sau import:
  - Auto replace shop address/contact text.
  - Auto apply logo/frame.
  - Require manual review before ready.

Output:

- Tao import job.
- Man hinh job detail hien progress, logs, count success/fail/skipped.
- San pham import xong mac dinh o status `draft` hoac `review_required`.
- Neu auto transform thanh cong, san pham van nen o `review_required` cho den khi user confirm.
- Neu phat hien noi dung shop nguon chua thay, gan validation flag va khong cho chuyen `ready`.

Luu y quan trong:

- Nen uu tien Shopee Open Platform cho shop ma nguoi dung co quyen.
- Voi shop bat ky, chi nen thu thap du lieu cong khai, co rate limit, caching va khong bypass co che bao ve.
- Hinh anh/noi dung copy tu shop khac co the co van de ban quyen; can co buoc review va chinh sua truoc khi su dung.

### 7.5. Target Shop Profiles

Dung de quan ly thong tin rieng cua shop dich. Day la module bat buoc neu he thong ho tro copy/import tu shop khac.

Fields:

- Ten shop.
- Ma shop noi bo.
- Dia chi shop.
- Thong tin lien he.
- Thong tin bao hanh/doi tra.
- Logo.
- Khung hinh/frame mac dinh.
- Image preset mac dinh.
- Cac cum tu thay the mac dinh, vi du ten shop nguon -> ten shop dich.
- Trang thai active/inactive.

Actions:

- Tao/sua/xoa target shop profile.
- Upload logo/frame.
- Gan image preset mac dinh.
- Cau hinh text replacement rules.
- Preview anh voi logo/frame cua shop dich.

### 7.6. Image Processing Settings

Preset fields:

- Ten preset.
- Resize/crop mode.
- Output ratio, vi du 1:1.
- Kich thuoc output.
- Background color hoac transparent.
- Padding/margin.
- Watermark/text overlay neu duoc phep.
- Logo overlay.
- Position.
- Format output: jpg/png/webp.
- Quality.
- Remove metadata.

Actions:

- Tao/sua/xoa preset.
- Preview preset tren anh mau.
- Apply preset cho mot san pham.
- Apply preset hang loat cho nhieu san pham.
- Luu anh goc va anh da xu ly rieng biet.

## 8. Data model de xuat

### 8.1. users

- id.
- email.
- password_hash.
- full_name.
- role.
- status.
- last_login_at.
- created_at.
- updated_at.

### 8.2. product_posts

- id.
- title.
- normalized_title.
- description.
- source_platform.
- source_shop_id.
- source_shop_name.
- source_product_id.
- source_url.
- target_shop_id.
- category_id.
- price.
- currency.
- stock.
- status.
- import_origin.
- requires_target_shop_transform.
- image_transform_status.
- content_transform_status.
- readiness_status.
- readiness_errors_json.
- raw_snapshot_id.
- created_by.
- updated_by.
- created_at.
- updated_at.
- archived_at.

### 8.3. product_images

- id.
- product_post_id.
- original_url.
- original_storage_key.
- processed_storage_key.
- sort_order.
- image_hash.
- width.
- height.
- status.
- processing_error.
- created_at.
- updated_at.

### 8.4. image_presets

- id.
- target_shop_id.
- name.
- config_json.
- is_default.
- created_by.
- created_at.
- updated_at.

### 8.5. import_jobs

- id.
- source_type.
- source_url.
- target_shop_id.
- image_preset_id.
- status.
- options_json.
- transform_options_json.
- total_count.
- success_count.
- failed_count.
- skipped_count.
- error_message.
- started_at.
- finished_at.
- created_by.
- created_at.

### 8.6. job_items

- id.
- job_id.
- item_type.
- source_url.
- source_product_id.
- status.
- result_product_post_id.
- error_message.
- created_at.
- updated_at.

### 8.7. raw_snapshots

- id.
- source_platform.
- source_url.
- payload_json.
- fetched_at.
- created_at.

### 8.8. audit_logs

- id.
- actor_user_id.
- action.
- entity_type.
- entity_id.
- before_json.
- after_json.
- ip_address.
- user_agent.
- created_at.

### 8.9. target_shops

- id.
- name.
- internal_code.
- address.
- contact_phone.
- contact_email.
- warranty_policy.
- return_policy.
- logo_storage_key.
- frame_storage_key.
- default_image_preset_id.
- status.
- created_by.
- created_at.
- updated_at.

### 8.10. text_replacement_rules

- id.
- target_shop_id.
- match_text.
- replacement_text.
- match_type.
- is_case_sensitive.
- field_scope.
- status.
- created_at.
- updated_at.

### 8.11. readiness_checks

- id.
- product_post_id.
- check_code.
- status.
- message.
- metadata_json.
- created_at.
- updated_at.

## 9. API spec de xuat

### 9.1. Auth

- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### 9.2. Dashboard

- `GET /api/dashboard/summary`
- `GET /api/dashboard/import-chart`
- `GET /api/dashboard/recent-jobs`
- `GET /api/dashboard/review-queue`

### 9.3. Product posts

- `GET /api/product-posts`
- `POST /api/product-posts`
- `GET /api/product-posts/:id`
- `PATCH /api/product-posts/:id`
- `DELETE /api/product-posts/:id`
- `POST /api/product-posts/:id/run-readiness-check`
- `POST /api/product-posts/:id/mark-ready`
- `POST /api/product-posts/bulk/status`
- `POST /api/product-posts/bulk/archive`
- `POST /api/product-posts/bulk/apply-image-preset`
- `POST /api/product-posts/bulk/apply-target-shop`
- `POST /api/product-posts/bulk/replace-shop-info`

### 9.4. Product images

- `POST /api/product-posts/:id/images`
- `PATCH /api/product-posts/:id/images/reorder`
- `DELETE /api/product-images/:imageId`
- `POST /api/product-images/:imageId/process`

### 9.5. Image presets

- `GET /api/image-presets`
- `POST /api/image-presets`
- `GET /api/image-presets/:id`
- `PATCH /api/image-presets/:id`
- `DELETE /api/image-presets/:id`
- `POST /api/image-presets/:id/preview`

### 9.6. Target shops

- `GET /api/target-shops`
- `POST /api/target-shops`
- `GET /api/target-shops/:id`
- `PATCH /api/target-shops/:id`
- `DELETE /api/target-shops/:id`
- `POST /api/target-shops/:id/logo`
- `POST /api/target-shops/:id/frame`
- `GET /api/target-shops/:id/replacement-rules`
- `POST /api/target-shops/:id/replacement-rules`
- `PATCH /api/text-replacement-rules/:id`
- `DELETE /api/text-replacement-rules/:id`

### 9.7. Shopee import

- `POST /api/imports/shopee-shop`
- `GET /api/import-jobs`
- `GET /api/import-jobs/:id`
- `POST /api/import-jobs/:id/cancel`
- `POST /api/import-jobs/:id/retry-failed`
- `POST /api/import-jobs/:id/apply-transform`

## 10. Kien truc he thong

De xuat bat dau voi modular monolith:

- `frontend-admin`: admin UI.
- `backend-api`: REST API.
- `worker`: background jobs cho import va image processing.
- `postgres`: database.
- `redis`: queue/cache.
- `object-storage`: S3/R2/MinIO.

Luon tach API request nhanh khoi viec nang:

- API chi validate request va tao job.
- Worker xu ly import, tai anh, transform anh, retry loi.
- Frontend poll hoac dung websocket/server-sent events de hien progress.

## 11. Yeu cau phi chuc nang

- Security:
  - Password hash bang argon2 hoac bcrypt.
  - JWT het han ngan + refresh token rotation.
  - RBAC theo role.
  - Audit log cho thao tac quan trong.
  - Validate input bang schema.
  - Rate limit auth va import endpoints.
- Reliability:
  - Job co retry/backoff.
  - Idempotency cho import de tranh duplicate.
  - Luu raw snapshot de debug.
  - Khong mat anh goc khi xu ly anh.
- Performance:
  - Pagination bat buoc cho list.
  - Index database cho status, source_product_id, source_shop_id, created_at.
  - Cache metadata shop/san pham neu hop le.
- Observability:
  - Structured logs.
  - Request id.
  - Job logs.
  - Error tracking.
- Compliance:
  - Ton trong dieu khoan cua Shopee va quyen so huu noi dung/hinh anh.
  - Nen co canh bao noi bo ve viec su dung du lieu/hinh anh tu shop khac.

## 12. Coding requirements cho base source code

### 12.1. Repository structure

Khuyen nghi monorepo:

```text
apps/
  admin-web/
  api/
  worker/
packages/
  database/
  shared-types/
  config/
  ui/
docs/
docker-compose.yml
.env.example
README.md
```

### 12.2. Backend coding requirements

- Framework: NestJS.
- Moi domain la mot module rieng:
  - `auth`.
  - `users`.
  - `target-shops`.
  - `product-posts`.
  - `product-images`.
  - `image-presets`.
  - `imports`.
  - `jobs`.
  - `audit-logs`.
- Khong de business logic trong controller.
- Controller chi nhan request, validate, goi service.
- DTO phai co validation.
- Service phai co unit test cho logic quan trong.
- Database access qua repository/service layer.
- Tat ca list endpoints phai ho tro pagination.
- Tat ca bulk actions phai tao job neu xu ly lau.
- Product post import tu Shopee khong duoc chuyen `ready` neu chua qua readiness checks.
- Logic thay thong tin shop nguon -> shop dich phai nam trong service rieng, co test rieng, khong hard-code trong controller/worker.
- Transform hinh anh theo target shop phai luu ca anh goc va anh final.
- Loi API theo format thong nhat:

```json
{
  "code": "PRODUCT_POST_NOT_FOUND",
  "message": "Product post not found",
  "details": {}
}
```

### 12.3. Frontend coding requirements

- Dung Gentelella lam layout/theme.
- Khong copy HTML lap lai cho moi page; can tao layout/components:
  - `AppShell`.
  - `Sidebar`.
  - `TopNav`.
  - `DataTable`.
  - `StatusBadge`.
  - `ConfirmModal`.
  - `ImageGalleryEditor`.
  - `JobProgress`.
  - `ReadinessChecklist`.
  - `TargetShopSelector`.
- UI phai co state:
  - loading.
  - empty.
  - error.
  - success.
  - permission denied.
- Bang product posts phai co pagination/filter/search.
- Form phai validate client-side va hien loi tu backend.
- Bulk actions phai co confirm modal.
- Product editor phai hien ro source shop, target shop va cac warning neu con du lieu shop nguon.
- Nut chuyen `ready` phai goi readiness check truoc, khong chi doi status tren UI.

### 12.4. Worker coding requirements

- Worker tach process voi API.
- Queue names de xuat:
  - `shopee-import`.
  - `image-processing`.
  - `bulk-product-update`.
  - `content-transform`.
  - `readiness-check`.
- Moi job phai cap nhat progress.
- Job phai retry duoc.
- Job phai luu loi theo tung item.
- Xu ly anh phai giu file goc.
- Worker import phai tao draft va raw snapshot truoc, sau do moi goi job transform neu user chon auto transform.
- Worker content transform phai ap dung replacement rules cua target shop va luu audit.

### 12.5. Database requirements

- Dung migration, khong sua database thu cong.
- Dung soft delete/archive voi product posts.
- Unique constraint de tranh duplicate:
  - `(source_platform, source_product_id)` neu source id co san.
  - hoac hash tu source url/title/shop neu khong co source id.
- Index can co cho `target_shop_id`, `readiness_status`, `requires_target_shop_transform`.
- JSON chi dung cho raw snapshot/config; truong truy van thuong xuyen phai tach cot rieng.

### 12.6. Testing requirements

- Unit test:
  - Auth service.
  - Product post service.
  - Image preset config validation.
  - Import duplicate detection.
  - Target shop replacement rules.
  - Readiness check rules.
- Integration test:
  - Login.
  - CRUD product post.
  - CRUD target shop.
  - Create import job.
  - Apply image preset job.
  - Replace shop info job.
- E2E test:
  - Login -> tao target shop -> import -> apply image preset -> replace shop info -> review -> ready.
- Frontend visual smoke:
  - Login page.
  - Dashboard.
  - Product list.
  - Product editor.

### 12.7. DevOps requirements

- `docker-compose` local gom Postgres, Redis, MinIO.
- `.env.example` day du bien moi truong.
- Script toi thieu:
  - `dev`.
  - `build`.
  - `test`.
  - `lint`.
  - `db:migrate`.
  - `db:seed`.
- CI chay lint, typecheck, test, build.
- Seed user admin local.

## 13. Roadmap de xuat

### Phase 1: Base platform

- Setup monorepo.
- Setup frontend admin shell.
- Setup backend API.
- Auth/RBAC.
- Database schema/migration.
- Target shop profile CRUD.
- Dashboard co mock/real summary co ban.

### Phase 2: Product post management

- Product posts CRUD.
- Product images upload/list/reorder/delete.
- Bulk actions co ban.
- Audit log.

### Phase 3: Image processing

- Image preset CRUD.
- Gan preset/logo/frame voi target shop.
- Preview preset.
- Worker xu ly anh.
- Apply mot/bulk nhieu san pham.

### Phase 4: Shopee import

- Import job tu shop URL.
- Luu raw snapshot.
- Duplicate detection.
- Gan target shop trong import flow.
- Auto apply image preset/logo/frame cua target shop.
- Auto replace thong tin dia chi/lien he shop.
- Readiness checks truoc khi ready.
- Job progress/logs.
- Review queue.

### Phase 5: Hardening

- Retry/cancel jobs.
- Error tracking.
- Permission hardening.
- E2E tests.
- Documentation.

## 14. Cac quyet dinh can chot som

- Co can dang truc tiep len Shopee hay chi quan ly/chuan bi noi dung?
- Co su dung Shopee Open Platform cho shop cua minh khong?
- Viec copy tu shop bat ky lay nhung truong nao: title, description, gia, bien the, anh, category, attributes?
- Thong tin shop dich gom nhung truong bat buoc nao: dia chi, lien he, logo, khung anh, chinh sach, footer mo ta?
- Anh goc tu shop nguon co duoc dung lam dau vao xu ly khong, hay bat buoc upload anh moi?
- Team hien manh ngon ngu nao: TypeScript, PHP, Python hay Java?
- He thong dung cho mot shop, nhieu shop, hay agency quan ly nhieu seller?
- Anh se luu o dau: local, S3, Cloudflare R2 hay server rieng?

## 15. Khuyen nghi cuoi

Nen bat dau voi NestJS + PostgreSQL + Redis/BullMQ + S3-compatible storage, frontend React/Vite hoac Next.js apply Gentelella theme. Kien truc modular monolith la hop ly nhat luc dau: du nhanh de xay MVP, nhung van du sach de tach worker/crawler/image service khi tai tang.

Phan copy san pham tu Shopee nen duoc coi la import workflow tao draft co review, khong nen lam thanh nut "clone va dang ngay". He thong can bat buoc thay logo/khung hinh/thong tin shop dich va chay readiness checks truoc khi bai dang duoc phep chuyen `ready`. Dieu nay dung voi muc tieu tiet kiem thoi gian tao du lieu ban dau, nhung van giu chat luong va giam rui ro khi day bai len Shopee.
