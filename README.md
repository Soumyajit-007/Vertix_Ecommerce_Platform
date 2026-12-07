# Vertix

Vertix is a 3D asset marketplace backend for discovering, listing, and purchasing downloadable 3D models and assets.

## Current implementation

- Express API with `/healthz`, `/api/v1/health`, and MySQL readiness at `/api/v1/ready`.
- Customer registration, login, refresh-token rotation, logout, and authenticated `GET /api/v1/auth/me`.
- bcrypt password hashing, Joi request validation, JWT access and refresh tokens, and hashed refresh-token records.
- Helmet, an explicit CORS origin list, request IDs, API/auth rate limits, Morgan request logs, and Winston JSON logs.
- OpenAPI 3 documentation at `/api-docs` and `/api-docs.json`.
- Sequelize models and migrations for accounts, assets, categories, carts, wishlists, orders, and download entitlements.
- Customer catalog with search, category/format/tag/price filters, sorting, pagination, and asset details.
- Customer cart, wishlist, demo checkout, order history, owned asset library, and entitlement-gated short-lived downloads.
- Admin-only asset upload/list/update/publish/archive/delete and category management using Multer and Cloudinary. Model files are authenticated raw assets; preview images and optional optimized GLB viewer previews are public Cloudinary assets.
- Docker and Docker Compose setup with MySQL 8.4; Jest and Supertest are available for test suites.

## API routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/healthz` | Process liveness |
| `GET` | `/api/v1/health` | API health |
| `GET` | `/api/v1/ready` | API and MySQL readiness |
| `POST` | `/api/v1/auth/register` | Create a customer account |
| `POST` | `/api/v1/auth/login` | Sign in |
| `POST` | `/api/v1/auth/refresh-token` | Rotate the HTTP-only refresh cookie |
| `POST` | `/api/v1/auth/logout` | Revoke the refresh token and clear the cookie |
| `GET` | `/api/v1/auth/me` | Read the current account using a bearer access token |
| `GET` | `/api/v1/categories` | List active catalog categories |
| `GET` | `/api/v1/assets` | Browse published assets (`search`, `category`, `format`, `tag`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`) |
| `GET` | `/api/v1/assets/:slug` | Read a published asset listing |
| `GET`, `POST`, `DELETE` | `/api/v1/cart`, `/api/v1/cart/items`, `/api/v1/cart/items/:assetId` | Customer cart management |
| `GET`, `POST`, `DELETE` | `/api/v1/wishlist`, `/api/v1/wishlist/:assetId` | Customer wishlist management |
| `POST` | `/api/v1/orders/checkout` | Create a demo order and grant ownership (no payment is charged) |
| `GET` | `/api/v1/orders`, `/api/v1/orders/:id` | Read the signed-in customer's orders |
| `GET` | `/api/v1/library` | List owned assets |
| `POST` | `/api/v1/library/:assetId/download` | Create a short-lived download URL for an owned asset |
| `GET`, `POST` | `/api/v1/admin/assets` | Admin asset list and multipart upload |
| `PATCH` | `/api/v1/admin/assets/:id`, `/api/v1/admin/assets/:id/status` | Admin metadata and publication management |
| `DELETE` | `/api/v1/admin/assets/:id` | Admin deletion (blocked when order records reference the asset) |
| `GET`, `POST` | `/api/v1/admin/categories` | Admin category list and creation |
| `PATCH`, `DELETE` | `/api/v1/admin/categories/:id` | Admin category updates and deletion |

Registration accepts `name`, `email`, `phone`, and `password` (12 to 72 characters, with a maximum of 72 UTF-8 bytes). Public registration always assigns the `CUSTOMER` role; admin accounts must be provisioned separately. Access tokens are returned in JSON; refresh tokens are set in an HTTP-only cookie.

## Demo scope and later production work

### Marketplace MVP

The current demo covers customer and admin roles, catalog browsing, asset upload and moderation, cart/wishlist, demo checkout, order records, ownership, and private source downloads. Checkout deliberately records `DEMO_PAID`; it is not a real payment flow.

Production extensions include a payment provider, currency/tax configuration, refund handling, creator self-service and payouts, ratings/reviews, download audit history, CI, deployment, monitoring, and test coverage.

### Decisions to settle before real payments and public launch

- Payment provider, currency, taxes, refunds, marketplace commission, and seller payouts.
- Whether assets support free downloads, multiple license tiers, updates, and bundles.
- Maximum 3D file size and accepted formats, plus whether paid source files stay in Cloudinary or move to object storage.
- Whether creators self-publish or admins approve asset listings.

This is a digital 3D asset marketplace: no physical-goods catalog, apparel sizing, color variants, or shipping-address workflow is planned. Asset-specific options such as license tiers, file formats, and version releases belong to the asset domain.

## Local setup

Copy `.env.example` to `.env`, then set local database credentials and secrets. The sample secrets are for local development only.

Create a Cloudinary account and copy its cloud name, API key, and API secret into the matching `CLOUDINARY_*` variables in `.env`. The API secret must stay server-side and `.env` is ignored by Git. Cloudinary is optional for starting the API, but asset uploads return `503` until all three values are configured.

To create the first admin, set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and a 12-to-72-byte `ADMIN_PASSWORD` in `.env`, then run `npm run db:seed:admin` after migrations. Public registration always creates a `CUSTOMER`; it cannot grant admin access. The admin seeder is idempotent and does not change an existing account's password.

The upload endpoint accepts one model file (up to `MAX_ASSET_FILE_BYTES`, 100 MiB by default), one preview image (up to 5 MiB), and an optional optimized `.glb` viewer preview (up to 5 MiB). The viewer preview is public, so upload a reduced preview copy rather than the paid source model. Supported source extensions are `.blend`, `.dae`, `.fbx`, `.glb`, `.gltf`, `.obj`, `.ply`, `.stl`, `.usd`, `.usdz`, and `.zip`; preview images may be JPG, PNG, or WebP. Uploaded assets start as drafts. Source files use Cloudinary's authenticated raw delivery type; preview assets use public delivery. Cloudinary supports raw uploads and authenticated delivery for access-restricted assets ([upload/access documentation](https://cloudinary.com/documentation/upload_parameters)).

### Docker Compose

```powershell
docker compose up --build
```

Compose starts MySQL, waits for its health check, runs the migration, and starts the API on `http://localhost:4000`. Swagger UI is available at `http://localhost:4000/api-docs`.

For Cloud Run with Cloud SQL, create a MySQL instance and attach it to both the API service and a one-off migration job. Set `CLOUD_SQL_CONNECTION_NAME` to the instance connection name (`project-id:region:instance-id`); the app connects through Cloud Run's `/cloudsql/...` Unix socket. Grant the Cloud Run service account the Cloud SQL Client role and store database credentials and application secrets in Secret Manager. Run `npm run db:migrate` from the job before deploying the matching API revision. For Cloud Run uploads with an optional GLB preview, use `MAX_ASSET_FILE_BYTES=20971520` to leave request-size room for the required preview image and optional viewer preview. Cloud SQL and Cloud Run may incur charges; check the current pricing and billing estimates before creating the database.

### Run the API directly

1. Start a local MySQL server and create the database named by `DB_NAME`.
2. Install dependencies with `npm ci`.
3. Run schema migrations with `npm run db:migrate`.
4. Optionally add starter category records with `npm run db:seed:categories`.
5. Create the admin account with `npm run db:seed:admin` after setting its environment variables.
6. Start the API with `npm run dev` or `npm start`.

Run the API smoke suite with `npm test`. It checks process/API health, the generated API specification, request validation, authentication gates, and structured 404 responses without requiring a separate test database.

Use `npm run db:migrate:undo` to undo the most recent migration. Database schema changes should be made through migrations rather than `sequelize.sync()` so each environment can move between known schema versions. Sequelize's migration workflow records applied migrations and defines both `up` and `down` changes ([Sequelize v6 migrations](https://sequelize.org/docs/v6/other-topics/migrations/)).

## Configuration

See `.env.example` for all supported variables. At minimum, configure `DB_NAME`, `DB_USER`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`; secrets must be at least 32 characters and must differ. Set `CORS_ORIGINS` to a comma-separated list of frontend origins. If running behind a trusted reverse proxy, set `TRUST_PROXY` to its hop count; leave it at `0` for direct local access.

The Compose file uses development cookie settings. Production deployments must use HTTPS and production secrets. The API process does not run migrations automatically; the Compose development command runs them before startup, while production deployments should run migrations as a release step.

## Project layout

```text
src/
  config/       app and Sequelize configuration
  controllers/  HTTP handlers
  docs/         OpenAPI specification
  middlewares/  authentication, validation, and error handling
  migrations/   versioned schema changes
  models/       Sequelize models and associations
  routes/       API route registration
  services/     business logic
  utils/        logger, async handler, and application errors
  validators/   Joi schemas
  app.js        Express application (safe to import)
  server.js     database connection and process lifecycle
tests/          Jest/Supertest API smoke checks
```
