-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OPERATOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ShopPermission" AS ENUM ('MANAGE', 'VIEW');

-- CreateEnum
CREATE TYPE "ProductPostStatus" AS ENUM ('DRAFT', 'PROCESSING', 'REVIEW_REQUIRED', 'READY', 'PUBLISHING', 'PUBLISHED', 'FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SnapshotType" AS ENUM ('IMPORT', 'PRE_REVIEW', 'PRE_PUBLISH');

-- CreateEnum
CREATE TYPE "TransformStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED');

-- CreateEnum
CREATE TYPE "ReadinessStatus" AS ENUM ('PENDING', 'PASSED', 'FAILED');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'PARTIALLY_SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "JobItemStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'SKIPPED', 'FAILED');

-- CreateEnum
CREATE TYPE "SourcePlatform" AS ENUM ('SHOPEE', 'MANUAL');

-- CreateEnum
CREATE TYPE "ImportOrigin" AS ENUM ('MANUAL', 'SHOPEE_OPEN_PLATFORM', 'SHOPEE_PUBLIC_REFERENCE');

-- CreateEnum
CREATE TYPE "ImageStatus" AS ENUM ('UPLOADED', 'IMPORTED', 'PROCESSING', 'PROCESSED', 'FAILED');

-- CreateEnum
CREATE TYPE "ShopeeAuthStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReplacementMatchType" AS ENUM ('EXACT', 'CONTAINS', 'REGEX');

-- CreateEnum
CREATE TYPE "ReplacementFieldScope" AS ENUM ('TITLE', 'DESCRIPTION', 'ALL');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'OPERATOR',
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "refresh_token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_shops" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "target_shop_id" TEXT NOT NULL,
    "permission" "ShopPermission" NOT NULL DEFAULT 'MANAGE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_shops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "target_shops" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "internal_code" TEXT NOT NULL,
    "address" TEXT,
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "warranty_policy" TEXT,
    "return_policy" TEXT,
    "logo_storage_key" TEXT,
    "frame_storage_key" TEXT,
    "default_image_preset_id" TEXT,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "target_shops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopee_shops" (
    "id" TEXT NOT NULL,
    "target_shop_id" TEXT NOT NULL,
    "shopee_shop_id" BIGINT NOT NULL,
    "region" TEXT,
    "name" TEXT,
    "status" "ShopeeAuthStatus" NOT NULL DEFAULT 'PENDING',
    "authorized_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopee_shops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopee_auth_tokens" (
    "id" TEXT NOT NULL,
    "shopee_shop_id" TEXT NOT NULL,
    "access_token" TEXT NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "refresh_expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopee_auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_posts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "normalized_title" TEXT,
    "description" TEXT,
    "source_platform" "SourcePlatform" NOT NULL DEFAULT 'MANUAL',
    "source_shop_id" TEXT,
    "source_shop_name" TEXT,
    "source_product_id" TEXT,
    "source_url" TEXT,
    "target_shop_id" TEXT,
    "category_id" TEXT,
    "price" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'VND',
    "stock" INTEGER NOT NULL DEFAULT 0,
    "status" "ProductPostStatus" NOT NULL DEFAULT 'DRAFT',
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "review_note" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by" TEXT,
    "import_origin" "ImportOrigin" NOT NULL DEFAULT 'MANUAL',
    "requires_target_shop_transform" BOOLEAN NOT NULL DEFAULT false,
    "image_transform_status" "TransformStatus" NOT NULL DEFAULT 'PENDING',
    "content_transform_status" "TransformStatus" NOT NULL DEFAULT 'PENDING',
    "readiness_status" "ReadinessStatus" NOT NULL DEFAULT 'PENDING',
    "readiness_errors_json" JSONB,
    "raw_snapshot_id" TEXT,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "archived_at" TIMESTAMP(3),

    CONSTRAINT "product_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_images" (
    "id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "original_url" TEXT,
    "original_storage_key" TEXT,
    "processed_storage_key" TEXT,
    "final_storage_key" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "image_hash" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "status" "ImageStatus" NOT NULL DEFAULT 'UPLOADED',
    "processing_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "sku" TEXT,
    "name" TEXT NOT NULL,
    "price" DECIMAL(12,2),
    "stock" INTEGER NOT NULL DEFAULT 0,
    "shopee_model_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_attributes" (
    "id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "shopee_attribute_id" TEXT,
    "attribute_name" TEXT NOT NULL,
    "value_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_attributes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "image_presets" (
    "id" TEXT NOT NULL,
    "target_shop_id" TEXT,
    "name" TEXT NOT NULL,
    "config_json" JSONB NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "image_presets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_jobs" (
    "id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "source_shop_id" TEXT,
    "target_shop_id" TEXT NOT NULL,
    "image_preset_id" TEXT,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "options_json" JSONB,
    "transform_options_json" JSONB,
    "total_count" INTEGER NOT NULL DEFAULT 0,
    "success_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "skipped_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_items" (
    "id" TEXT NOT NULL,
    "job_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "source_url" TEXT,
    "source_product_id" TEXT,
    "status" "JobItemStatus" NOT NULL DEFAULT 'QUEUED',
    "result_product_post_id" TEXT,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publish_jobs" (
    "id" TEXT NOT NULL,
    "target_shop_id" TEXT NOT NULL,
    "shopee_shop_id" TEXT,
    "status" "PublishStatus" NOT NULL DEFAULT 'QUEUED',
    "options_json" JSONB,
    "total_count" INTEGER NOT NULL DEFAULT 0,
    "success_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "publish_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publish_job_items" (
    "id" TEXT NOT NULL,
    "publish_job_id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'QUEUED',
    "shopee_item_id" TEXT,
    "shopee_item_url" TEXT,
    "error_code" TEXT,
    "error_message" TEXT,
    "request_json" JSONB,
    "response_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publish_job_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publish_logs" (
    "id" TEXT NOT NULL,
    "publish_job_id" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "publish_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raw_snapshots" (
    "id" TEXT NOT NULL,
    "source_platform" "SourcePlatform" NOT NULL,
    "source_url" TEXT NOT NULL,
    "source_shop_id" TEXT,
    "source_product_id" TEXT,
    "payload_json" JSONB NOT NULL,
    "fetched_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raw_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_snapshots" (
    "id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "raw_snapshot_id" TEXT NOT NULL,
    "snapshot_type" "SnapshotType" NOT NULL DEFAULT 'IMPORT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_revisions" (
    "id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "text_replacement_rules" (
    "id" TEXT NOT NULL,
    "target_shop_id" TEXT NOT NULL,
    "match_text" TEXT NOT NULL,
    "replacement_text" TEXT NOT NULL,
    "match_type" "ReplacementMatchType" NOT NULL DEFAULT 'CONTAINS',
    "is_case_sensitive" BOOLEAN NOT NULL DEFAULT false,
    "field_scope" "ReplacementFieldScope" NOT NULL DEFAULT 'ALL',
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "text_replacement_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "readiness_checks" (
    "id" TEXT NOT NULL,
    "product_post_id" TEXT NOT NULL,
    "check_code" TEXT NOT NULL,
    "status" "ReadinessStatus" NOT NULL,
    "message" TEXT,
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "readiness_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "before_json" JSONB,
    "after_json" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "auth_sessions_user_id_expires_at_idx" ON "auth_sessions"("user_id", "expires_at");

-- CreateIndex
CREATE INDEX "auth_sessions_expires_at_idx" ON "auth_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "user_shops_target_shop_id_idx" ON "user_shops"("target_shop_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_shops_user_id_target_shop_id_key" ON "user_shops"("user_id", "target_shop_id");

-- CreateIndex
CREATE UNIQUE INDEX "target_shops_internal_code_key" ON "target_shops"("internal_code");

-- CreateIndex
CREATE INDEX "target_shops_status_idx" ON "target_shops"("status");

-- CreateIndex
CREATE UNIQUE INDEX "shopee_shops_shopee_shop_id_key" ON "shopee_shops"("shopee_shop_id");

-- CreateIndex
CREATE INDEX "shopee_shops_target_shop_id_idx" ON "shopee_shops"("target_shop_id");

-- CreateIndex
CREATE INDEX "shopee_auth_tokens_shopee_shop_id_expires_at_idx" ON "shopee_auth_tokens"("shopee_shop_id", "expires_at");

-- CreateIndex
CREATE INDEX "product_posts_target_shop_id_idx" ON "product_posts"("target_shop_id");

-- CreateIndex
CREATE INDEX "product_posts_target_shop_id_source_platform_source_shop_id_idx" ON "product_posts"("target_shop_id", "source_platform", "source_shop_id", "source_product_id");

-- CreateIndex
CREATE INDEX "product_posts_status_created_at_idx" ON "product_posts"("status", "created_at");

-- CreateIndex
CREATE INDEX "product_posts_review_status_updated_at_idx" ON "product_posts"("review_status", "updated_at");

-- CreateIndex
CREATE INDEX "product_posts_readiness_status_idx" ON "product_posts"("readiness_status");

-- CreateIndex
CREATE INDEX "product_posts_requires_target_shop_transform_idx" ON "product_posts"("requires_target_shop_transform");

-- CreateIndex
CREATE INDEX "product_images_product_post_id_sort_order_idx" ON "product_images"("product_post_id", "sort_order");

-- CreateIndex
CREATE INDEX "product_variants_product_post_id_idx" ON "product_variants"("product_post_id");

-- CreateIndex
CREATE INDEX "product_variants_product_post_id_sku_idx" ON "product_variants"("product_post_id", "sku");

-- CreateIndex
CREATE INDEX "product_attributes_product_post_id_idx" ON "product_attributes"("product_post_id");

-- CreateIndex
CREATE INDEX "product_attributes_product_post_id_shopee_attribute_id_idx" ON "product_attributes"("product_post_id", "shopee_attribute_id");

-- CreateIndex
CREATE INDEX "image_presets_target_shop_id_is_default_idx" ON "image_presets"("target_shop_id", "is_default");

-- CreateIndex
CREATE INDEX "import_jobs_status_created_at_idx" ON "import_jobs"("status", "created_at");

-- CreateIndex
CREATE INDEX "job_items_job_id_status_idx" ON "job_items"("job_id", "status");

-- CreateIndex
CREATE INDEX "job_items_result_product_post_id_idx" ON "job_items"("result_product_post_id");

-- CreateIndex
CREATE INDEX "publish_jobs_status_created_at_idx" ON "publish_jobs"("status", "created_at");

-- CreateIndex
CREATE INDEX "publish_job_items_publish_job_id_status_idx" ON "publish_job_items"("publish_job_id", "status");

-- CreateIndex
CREATE INDEX "publish_job_items_product_post_id_idx" ON "publish_job_items"("product_post_id");

-- CreateIndex
CREATE INDEX "publish_logs_publish_job_id_created_at_idx" ON "publish_logs"("publish_job_id", "created_at");

-- CreateIndex
CREATE INDEX "raw_snapshots_source_platform_fetched_at_idx" ON "raw_snapshots"("source_platform", "fetched_at");

-- CreateIndex
CREATE INDEX "raw_snapshots_source_platform_source_shop_id_source_product_idx" ON "raw_snapshots"("source_platform", "source_shop_id", "source_product_id");

-- CreateIndex
CREATE INDEX "post_snapshots_raw_snapshot_id_idx" ON "post_snapshots"("raw_snapshot_id");

-- CreateIndex
CREATE UNIQUE INDEX "post_snapshots_product_post_id_raw_snapshot_id_snapshot_typ_key" ON "post_snapshots"("product_post_id", "raw_snapshot_id", "snapshot_type");

-- CreateIndex
CREATE INDEX "post_revisions_created_by_created_at_idx" ON "post_revisions"("created_by", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "post_revisions_product_post_id_version_key" ON "post_revisions"("product_post_id", "version");

-- CreateIndex
CREATE INDEX "text_replacement_rules_target_shop_id_status_idx" ON "text_replacement_rules"("target_shop_id", "status");

-- CreateIndex
CREATE INDEX "readiness_checks_product_post_id_status_idx" ON "readiness_checks"("product_post_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "readiness_checks_product_post_id_check_code_key" ON "readiness_checks"("product_post_id", "check_code");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_shops" ADD CONSTRAINT "user_shops_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_shops" ADD CONSTRAINT "user_shops_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "target_shops" ADD CONSTRAINT "target_shops_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "target_shops" ADD CONSTRAINT "target_shops_default_image_preset_id_fkey" FOREIGN KEY ("default_image_preset_id") REFERENCES "image_presets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopee_shops" ADD CONSTRAINT "shopee_shops_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopee_auth_tokens" ADD CONSTRAINT "shopee_auth_tokens_shopee_shop_id_fkey" FOREIGN KEY ("shopee_shop_id") REFERENCES "shopee_shops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_posts" ADD CONSTRAINT "product_posts_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_posts" ADD CONSTRAINT "product_posts_raw_snapshot_id_fkey" FOREIGN KEY ("raw_snapshot_id") REFERENCES "raw_snapshots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_posts" ADD CONSTRAINT "product_posts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_posts" ADD CONSTRAINT "product_posts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_posts" ADD CONSTRAINT "product_posts_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_attributes" ADD CONSTRAINT "product_attributes_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_presets" ADD CONSTRAINT "image_presets_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_items" ADD CONSTRAINT "job_items_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "import_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_items" ADD CONSTRAINT "job_items_result_product_post_id_fkey" FOREIGN KEY ("result_product_post_id") REFERENCES "product_posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_shopee_shop_id_fkey" FOREIGN KEY ("shopee_shop_id") REFERENCES "shopee_shops"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_job_items" ADD CONSTRAINT "publish_job_items_publish_job_id_fkey" FOREIGN KEY ("publish_job_id") REFERENCES "publish_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_job_items" ADD CONSTRAINT "publish_job_items_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publish_logs" ADD CONSTRAINT "publish_logs_publish_job_id_fkey" FOREIGN KEY ("publish_job_id") REFERENCES "publish_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_snapshots" ADD CONSTRAINT "post_snapshots_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_snapshots" ADD CONSTRAINT "post_snapshots_raw_snapshot_id_fkey" FOREIGN KEY ("raw_snapshot_id") REFERENCES "raw_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "text_replacement_rules" ADD CONSTRAINT "text_replacement_rules_target_shop_id_fkey" FOREIGN KEY ("target_shop_id") REFERENCES "target_shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "readiness_checks" ADD CONSTRAINT "readiness_checks_product_post_id_fkey" FOREIGN KEY ("product_post_id") REFERENCES "product_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
