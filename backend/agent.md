# Backend Guide

## Purpose

This directory contains the Express API for the Ecommerce clone. It currently uses MongoDB through Mongoose for application data. A PostgreSQL pool helper and Prisma configuration are also present, but neither is connected to the Express application flow; MongoDB is the database used by the implemented controllers and models.

The API handles customer, seller, and admin accounts; cookie-based authentication; seller products; categories; and homepage header/banner content. Images are uploaded to ImageKit.

## Start Here

- `server.js` loads environment configuration, starts the MongoDB connection, and listens on `PORT`.
- `src/app.js` configures CORS, JSON and URL-encoded body parsing, cookie parsing, and mounts the API router at `/api`.
- `src/routes/post.routes.js` is the authoritative API route table. Check it before documenting or adding an endpoint; controller exports do not necessarily mean a feature is routed.
- Controllers implement endpoint behavior, models define MongoDB documents, and middleware handles input validation, authentication, and coarse role checks.

## Project Map

```text
backend/
├── server.js                         # Server entry point
├── package.json                      # CommonJS project and npm scripts
├── prisma.config.ts                  # Prisma skill configuration; not used by API startup
├── src/
│   ├── app.js                        # Express middleware and /api mount
│   ├── config/
│   │   ├── environment.config.js     # Loads and validates required environment values
│   │   ├── imagekit.config.js        # ImageKit client
│   │   └── multer.config.js          # In-memory image upload limits and MIME allowlist
│   ├── controllers/
│   │   ├── auth.controller.js        # Registration, login, sessions, password endpoints, profile
│   │   ├── admin.controller.js       # Seller/category approval and account/category lists
│   │   ├── seller.controller.js      # Product creation and seller-owned product updates
│   │   ├── product.controller.js     # Public product reads; delete implementation is not routed
│   │   ├── createHomepage.controller.js # Admin header/banner writes and ImageKit uploads
│   │   └── getHomePage.controller.js # Public header/published-banner reads
│   ├── middleware/
│   │   ├── auth.middleware.js        # Zod request validation and AccessToken cookie auth
│   │   ├── role.middleware.js        # Allows admin or seller; controllers narrow access as needed
│   │   └── multer.middleware.js      # Present upload middleware module
│   ├── model/                        # Mongoose schemas and models
│   ├── mongodb/connect.mondoDb.js    # MongoDB connection helper (filename spelling is intentional)
│   ├── routes/post.routes.js         # All currently mounted API endpoints
│   ├── supabseDb/connect.supabaseDb.js # Optional PostgreSQL pool helper (filename spelling is intentional)
│   ├── utils/
│   │   ├── cookies.utils.js          # JWT creation and cookie options
│   │   └── errors.utils.js           # Error logging helper
│   └── validations/user.validation.js # Zod registration/login schemas
└── uploads/                          # Local directory; current Multer uses memory storage
```

## Local Setup

From this directory:

```bash
npm install
npm run dev
```

`npm run dev` runs `nodemon server.js`. The package does not currently define a working test suite (`npm test` intentionally exits with an error).

Create a local `.env` with these values. Never commit real secrets:

```env
PORT=2222
NODE_ENV=development
JWT_ACCESS_SECRET=<secret>
JWT_REFRESH_SECRET=<secret>
MONGODBURL=<mongodb-connection-string>
IMAGEKIT_PUBLIC_KEY=<imagekit-public-key>
IMAGEKIT_PRIVATE_KEY=<imagekit-private-key>
IMAGEKIT_URL_ENDPOINT_URL=<imagekit-url-endpoint>
FRONTEND_URL=http://localhost:3000
```

`PORT`, `NODE_ENV`, both JWT secrets, `MONGODBURL`, and all three ImageKit values are required by `environment.config.js`. `FRONTEND_URL` is optional and defaults to `http://localhost:3000` in the CORS setup. The PostgreSQL helper reads `DATABASE_SUPABSE_URL` (note the current misspelling) directly from `process.env`; it is not required for the implemented API and is not called during startup.

## Request Pipeline

1. `server.js` imports `environment.config.js`, which calls `dotenv.config()` and throws during startup when a required value is missing.
2. Express enables credentialed CORS for `FRONTEND_URL`, parses JSON and URL-encoded bodies, parses cookies, then mounts `post.routes.js` under `/api`.
3. For authenticated endpoints, `validateAccessToken` reads the `AccessToken` HttpOnly cookie, verifies it with `JWT_ACCESS_SECRET`, loads the user from MongoDB without the password field, and attaches the document to `req.user`.
4. `checkRole` allows users with role `admin` or `seller`. Controllers that need admin-only or seller-only behavior check the exact role themselves. Product updates also verify the seller owns the product.
5. Controllers query or mutate Mongoose models and return JSON. Response shapes are not fully standardized: most use `success` and `message`, but result fields vary by endpoint.

The API expects browser clients to send cookies on cross-origin requests (for example, `credentials: "include"` in `fetch`). Authentication tokens are not read from an Authorization header.

## Routes

All paths below are prefixed with `/api`. “Public” means no authentication middleware is attached by the route; it does not imply the endpoint is safe for production use.

| Method | Path | Access | Behavior / input |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Customer registration. JSON: `name`, `username`, `email`, `password`, `phoneNum`. Sets auth cookies. |
| POST | `/auth/register/seller` | Public | Seller registration with the same fields. New sellers have `isApproved: false`; registration still sets auth cookies. |
| POST | `/auth/register/admin` | Public | Admin registration with the same fields. This is currently publicly reachable and should be restricted before production. |
| POST | `/auth/login` | Public | JSON: `email`, `password`. Sets access/refresh cookies and returns the user role. |
| POST | `/auth/logout` | Authenticated | Deletes a matching stored session and clears cookies. |
| POST | `/auth/gen-token` | Refresh cookie | Verifies `RefreshToken`, rotates tokens, and updates the matching stored session when found. |
| POST | `/auth/forget-password` | Public, incomplete | Password recovery implementation is broken/incomplete; do not rely on it. |
| POST | `/auth/reset-password` | Authenticated | JSON: `oldPassword`, `newPassword`; changes the signed-in user's password. |
| GET | `/user/me` | Authenticated | Returns the current user without the password field. |
| POST | `/admin/sellers/:id/approval` | Authenticated; admin only in controller | Toggles a seller's `isApproved` state. |
| POST | `/admin/category/:id/approval` | Authenticated; admin only in controller | Toggles a category's `isApprove` state. |
| GET | `/admin/get-sellers` | Authenticated; admin only in controller | Returns seller accounts. |
| GET | `/admin/get-users` | Authenticated; admin only in controller | Returns customer accounts. |
| POST | `/admin/generate-category` | Authenticated; admin only in controller | JSON: `categoryType`, optional `description`; creates a category. |
| POST | `/seller/upload-product` | Authenticated; seller only in controller | Multipart form: `productName`, `description`, `price`, `stock`, `category`, and `images` (up to 5). |
| PATCH | `/product/:id/update-details` | Authenticated; seller only in controller | JSON: `description`, `price`, `stock`, `category`; only the owning seller may update. |
| GET | `/seller/:id/products` | Public | Returns products for a seller ID. |
| GET | `/category/:id/products` | Public | Returns products for a category ID. |
| GET | `/product/:id` | Public | Returns a product by MongoDB ID. |
| POST | `/admin/generate-header` | Authenticated; admin only in controller | Multipart: `logo` image, `navLinks` and `authLinks` as JSON arrays (string values are parsed). Creates or replaces the singleton header. |
| GET | `/header` | Public | Returns the newest header document. |
| POST | `/admin/generate-banner` | Authenticated; admin only in controller | Multipart: `image`, plus `title`, `description`, optional `buttonText`, `buttonLink`, and `status`. |
| GET | `/banner` | Public | Returns banners with `status: "published"`, newest first. |

There is no mounted route for product deletion, wishlist operations, category listing, or a general product listing. Do not infer API support from the model or exported controller alone.

## Authentication and Sessions

- Passwords are hashed with bcrypt (12 rounds) on registration and password reset.
- Access JWTs expire after 15 minutes; refresh JWTs expire after 7 days.
- Both are stored in HttpOnly cookies named `AccessToken` and `RefreshToken`. Cookies use `sameSite: "lax"`; `secure` is enabled when `NODE_ENV === "production"`.
- The refresh token is also stored in MongoDB in `TokenModel`, associated with user, IP address, user agent, and expiry. `expiresAt` has a TTL index.
- The access-token middleware queries MongoDB for each protected request and sets `req.user`.
- Login/register responses do not return token strings in JSON; browser clients rely on cookie storage.

## Models

- **User** (`user.model.js`): `name`, `username`, `email`, hashed `password`, `role` (`customer`, `seller`, `admin`), 10-digit `phoneNum`, `isActive`, and `isApproved`. Username, email, and phone are unique. Timestamps are enabled.
- **Product** (`product.model.js`): `productName`, `description`, `price`, integer `stock`, category and seller ObjectId references, 1–5 `{ url, fileId }` images, and `isActive`. Timestamps are enabled.
- **Category** (`Category.model.js`): unique `categoryType`, optional `description`, and `isApprove` (defaults true). Timestamps are enabled.
- **Banner** (`banner.model.js`): title, description, image `{ url, fileId }`, button text/link, and `status` (`draft` or `published`). Timestamps are enabled.
- **Header** (`header.model.js`): logo `{ url, fileId }`, `navLinks`, and `authLinks`. This schema has no timestamps.
- **Token** (`token.model.js`): string session `_id`, user reference, refresh token, expiry, user-agent, and IP address. Has user/token and TTL indexes.
- **Wishlist** (`wishlist.model.js`): product and user references. There is no active wishlist controller route; its schema uses `{ timestamp: true }` rather than Mongoose's `timestamps` option.

## Uploads and External Services

Multer uses memory storage, allows JPEG/PNG/WebP MIME types, and limits each file to 2 MB. Product uploads use field name `images` (maximum five); header and banner endpoints use `logo` and `image` respectively. Controllers upload the in-memory file buffer to ImageKit folders `/products`, `/header`, and `/banners`, then store the returned URL and file ID in MongoDB. Files are not currently written to `uploads/` by this middleware.

MongoDB is connected through Mongoose. `src/supabseDb/connect.supabaseDb.js` exports a `pg.Pool` wrapper and a `testDatabase()` function, but current controllers do not import it. `prisma.config.ts` only configures Prisma agent skills; there is no Prisma schema or Prisma-backed application logic in the current backend tree.

## Validation and Response Conventions

Registration and login use Zod schemas in `src/validations/user.validation.js`. Passwords must have at least eight characters with uppercase, lowercase, a digit, and one of `@$!%*?&`. Registration also requires a valid email and exactly 10 numeric phone digits. Login applies the same password-strength expression as registration.

Validation middleware stores parsed values in `req.data`. Validation failures generally return HTTP 400 with `success: false` and an `errors` array. Most controller responses include `success` and `message`, but payload keys vary (`data`, `header`, `banner`, `productList`, `sellers`, `customer`, etc.); check the specific controller when integrating.

## Known Gaps and Behaviors to Keep in Mind

- `/auth/register/admin` is public. Do not deploy this API as-is if unrestricted admin creation is unacceptable.
- Seller registration creates an authenticated session immediately even though `isApproved` is false. Product controllers check the seller role but do not check approval status.
- `forgetPassword` references an undefined `user` and is explicitly unfinished. It is not a working password recovery flow.
- The product delete route is commented out. Its controller references undeclared `Product` and `imagekitConfig` symbols; do not enable it without fixing and testing it.
- Wishlist logic is commented out and no wishlist route is mounted.
- Seller/category approval handlers do not consistently handle a missing category/user before dereferencing or updating it.
- Product listing and lookup controllers use misspelled `.lenth` checks. Empty seller/category result arrays and missing product documents may not follow their intended “not found” response.
- Public product queries do not filter by `isActive` or category approval.
- Product update's required-field checks reject valid numeric zero values for `price` or `stock` because they use truthiness.
- `checkRole` is deliberately broad (admin or seller). Keep exact authorization checks in controllers for admin-only operations and owner-only product updates.
- `connectDb()` catches connection errors internally, and `server.js` does not await the returned promise before listening. The server may begin accepting requests even if MongoDB is unavailable.
- Error handling/logging is controller-local rather than centralized; avoid assuming a global Express error handler exists.

## Change Guidelines

When changing the backend, update the route table and this guide when public API behavior changes. Keep request field names and multipart field names in sync with frontend service calls. Add authentication before mounting private handlers, then enforce the exact role and resource ownership in the controller. Never log passwords, JWTs, cookies, or environment secrets. Prefer focused validation of the touched route/controller; no automated backend tests are currently configured.