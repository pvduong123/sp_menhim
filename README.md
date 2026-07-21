# Shopee Management

Internal product post management and Shopee publishing console.

## Technical stack

- Frontend: Next.js, TypeScript, Gentelella-inspired admin UI.
- API: NestJS, TypeScript, Prisma, PostgreSQL.
- Worker: NestJS, BullMQ, Redis.
- Storage: local server filesystem through a storage abstraction.
- Image processing: Sharp.
- Shopee integration: Open Platform OAuth/signing and publish queue scaffold.

## Repository layout

```text
apps/
  admin-web/   Next.js admin console
  api/         NestJS REST API
  worker/      BullMQ background processors
packages/
  config/      Shared queue/storage constants
  database/    Prisma schema, client, seed
  shared-types/
  ui/
docs/
storage/
```

## Local setup

```bash
cp .env.example .env
pnpm install
docker compose up -d
pnpm db:client
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Default local admin seed:

```text
email: admin@example.com
password: admin123456
```

## Local services

- Admin web: http://localhost:3000
- API: http://localhost:4000/api
- Swagger: http://localhost:4000/api/docs
- Postgres: localhost:5432
- Redis: localhost:6379

## MVP boundaries

The base source includes the architecture and scaffolding for:

- Auth/RBAC foundation.
- Target shop CRUD foundation.
- Product post CRUD foundation.
- Readiness checks before publish.
- Shopee authorization URL signing scaffold.
- Shopee import and publish queue skeletons.
- Local storage provider.
- Prisma schema for import, image processing, publish logs, and audit.

The actual Shopee product payload mapping and Open Platform item API calls are intentionally left for the Shopee integration phase, after credentials, category mapping, attributes, and image payload requirements are finalized.

## Publish rules

Product posts must pass readiness checks before queueing a publish job:

- Target shop is selected.
- Shopee shop is authorized.
- Final publish images are ready.
- Category is selected.

Bulk and scheduled publish should reuse the same queue and readiness checks.
