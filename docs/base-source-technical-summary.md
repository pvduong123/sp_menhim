# Base Source Technical Summary

## Confirmed decisions

- MVP publishes to Shopee.
- Initial publish mode is single product post.
- Bulk and scheduled publish will be added later.
- Shopee import includes metadata and images.
- Shopee Open Platform is used for owned/authorized shops.
- Frontend uses Next.js.
- Gentelella is used as the admin UI foundation, not as the app framework.
- MVP storage is local server filesystem.
- The first business scope is one shop, but schema and services are multi-shop ready.

## Architecture

```text
Next.js admin web
NestJS API
NestJS BullMQ worker
PostgreSQL + Prisma
Redis queues
Local file storage provider
Shopee Open Platform integration
```

## Queue names

- `shopee-import`
- `image-processing`
- `content-transform`
- `readiness-check`
- `shopee-publish`
- `bulk-product-update`

## Base modules

- `auth`
- `users`
- `target-shops`
- `product-posts`
- `storage`
- `shopee`
- worker processors for import, image, content, readiness, publish

## Next implementation phases

1. Add guarded auth flow and refresh-token persistence.
2. Complete product post editor APIs.
3. Add image upload and Sharp processing pipeline.
4. Implement Shopee OAuth token exchange and refresh.
5. Implement Shopee category/attribute mapping.
6. Implement single product publish payload and response handling.
7. Add public-reference import with raw snapshot and image download.
8. Add bulk and scheduled publish.
