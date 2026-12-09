# Backend Agent Guide

## Purpose

This document describes the backend as it exists in this repository. It is intended so an AI or developer can understand the structure, trace a request, modify code in the correct layer, and avoid breaking the authentication and session model.

The backend is a CommonJS Node.js/Express service for an ecommerce application. MongoDB is the primary persistent store. ImageKit stores uploaded product/header/banner media. Supabase/PostgreSQL code exists as a separate, currently unmounted database helper and is not the application database used by the models.

## High-level runtime flow

1. `server.js` loads environment configuration and the Express app.
2. `server.js` calls `connectDb()` to connect to MongoDB, then starts listening on `PORT`.
3. `src/app.js` adds CORS, JSON/form parsing, and cookie parsing.
4. The only route mounted by `src/app.js` today is `/api/auth`, backed by `src/modules/auth/auth.routes.js`.
5. `src/routes/post.routes.js` is complete enough to define ecommerce/admin/seller/homepage routes, but its mount line is commented out in `src/app.js`.
6. Consequently, the full ecommerce routes in `post.routes.js` are currently inactive unless that router is mounted.

## Directory map

```text
backend/
├── server.js                 # Process entry point
├── package.json              # Dependencies and npm scripts
├── prisma.config.ts          # Prisma CLI skill configuration only
├── .env                      # Local environment values; never commit or expose
└── src/
    ├── app.js                # Express middleware and active router mounting
    ├── config/
    │   ├── environment.config.js
    │   ├── imagekit.config.js
    │   └── multer.config.js
    ├── middleware/
    │   ├── auth.middleware.js
    │   ├── role.middleware.js
    │   └── multer.middleware.js
    ├── modules/
    │   └── auth/             # Primary/layered auth module
    ├── controllers/           # Legacy route controllers
    ├── routes/
    │   └── post.routes.js     # Legacy/inactive ecommerce route table
    ├── model/                 # Mongoose schemas and models
    ├── mongodb/
    │   └── connect.mondoDb.js
    ├── supabseDb/
    │   └── connect.supabaseDb.js
    ├── utils/
    │   ├── cookies.utils.js
    │   ├── errors.utils.js
    │   └── password.utils.js
    └── validations/
        └── user.validation.js
```

## Technology and dependencies

- Node.js with CommonJS modules (`type: "commonjs"`).
- Express 5.
- Mongoose 9 for MongoDB schemas and queries.
- Zod 4 for auth request validation.
- bcrypt 6 with cost factor 12 for password hashing.
- jsonwebtoken 9 for access/refresh JWTs.
- cookie-parser for HttpOnly cookies.
- CORS for the frontend origin.
- Multer 2 with memory storage for image uploads.
- ImageKit for remote image storage.
- `pg` and Supabase PostgreSQL helper code, but no Prisma schema or active Prisma database use.
- Nodemon for development.

Run the backend with:

```bash
cd backend
npm install
npm run dev
```

There is no working test script (`npm test` currently fails intentionally). There is no build step.

## Entry points

### `server.js`

- Imports `environment.config.js`, `app.js`, and the MongoDB connector.
- Calls `connectDb()` without awaiting it before `app.listen(...)`.
- Starts Express on `configData.PORT`.
- Logs startup and database connection state.
- Does not contain separate HTTPS setup, clusters, or a shutdown handler.

Because `connectDb()` is asynchronous but not awaited, the HTTP server can start while MongoDB is still connecting. The environment module also throws immediately if required variables are missing.

### `src/app.js`

Active middleware order:

1. CORS with `FRONTEND_URL` or `http://localhost:3000`, credentials enabled.
2. `express.json()`.
3. `express.urlencoded({ extended: true })`.
4. `cookieParser()`.
5. `/api/auth` auth router.

The broader router is commented out:

```js
// app.use("/api", apiRoutes);
```

Do not assume `/api/user/me`, `/api/admin/...`, or `/api/seller/...` exist over HTTP until this mount is restored and the route table is corrected.

## Environment configuration

`src/config/environment.config.js` loads `.env` and exports a normalized configuration object.

Required variables:

- `PORT`
- `NODE_ENV`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `MONGODBURL`
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_URL_ENDPOINT_URL`

Frontend origin is read directly by `src/app.js` from `FRONTEND_URL`, with a localhost fallback.

Supabase helper usage additionally looks for `DATABASE_SUPABSE_URL`.

Configuration rules:

- Never print or log secret values.
- Keep `.env` out of source control; `.gitignore` ignores `.env*`.
- Use strong, distinct access and refresh JWT secrets.
- `secure` cookies should be enabled by production `NODE_ENV`.
- `MONGODBURL` is the MongoDB URI used by the active Mongoose connection.

## MongoDB design

MongoDB connection code is in `src/mongodb/connect.mondoDb.js`. It calls `mongoose.connect(configData.MONGO_URI)`.

The application uses Mongoose collections as the domain persistence layer:

| Collection/model | Purpose |
|---|---|
| `User` | Customers, sellers, and admins |
| `Token` | Refresh session per user/device |
| `Product` | Ecommerce product catalog data |
| `Category` | Product categories and approval state |
| `Header` | One active homepage header configuration |
| `Banner` | Homepage marketing banners |
| `Wishlist` | Customer wishlist links between user and product |

### User model

Fields:

- `name`
- `username`, unique
- `email`, unique and lowercased
- `password`, bcrypt hash
- `phoneNum`, unique ten-digit string
- `role`: `customer`, `seller`, or `admin`
- `isActive`: defaults to `false` in the model
- `isApproved`: defaults to `false`
- timestamps

Registration explicitly sets `isActive: true`. Customer and admin registrations set `isApproved: true`; seller registration sets it to `false`.

### Token model

One session document is intended per `userId + deviceId`.

Fields include refresh token, expiry, user agent, IP address, and timestamps.

Indexes:

- Unique compound index on `{ userId, deviceId }`.
- TTL index on `expiresAt` for automatic expiration.

The 7-day refresh-token expiry is also represented in MongoDB. `createSession()` uses an upsert so logging in on the same device replaces that device's refresh session.

### Product model

Products contain name, description, price, stock, category reference, seller reference, 1–5 ImageKit image objects, active state, and timestamps.

The schema requires a category and seller ObjectId reference. Image objects contain both a public URL and an ImageKit `fileId`.

### Header, banner, category, and wishlist models

- Header stores logo data plus `navLinks` and `authLinks` arrays.
- Banner stores title, description, image, button fields, status, and timestamps.
- Category stores unique category type, description, and approval state.
- Wishlist stores product and user ObjectIds.

## Primary authentication module

The active auth implementation is:

- `src/modules/auth/auth.routes.js`
- `src/modules/auth/auth.controller.js`
- `src/modules/auth/auth.service.js`
- `src/modules/auth/auth.validation.js`
- `src/modules/auth/auth.constants.js`

This module follows a route -> middleware -> controller -> service -> model/utilities flow.

### Auth design principles

The auth module uses a **modular, layered architecture**:

- **Separation of concerns:** routes define endpoints, middleware validates/authenticates, controllers coordinate HTTP responses, services implement business logic, and Mongoose models own persistence.
- **Single responsibility:** registration, login, session replacement, logout, password reset, and token generation are separate functions.
- **Feature encapsulation:** auth constants, validation, routes, controllers, and services are kept in `modules/auth`.
- **Middleware composition:** reusable validation and authentication middleware runs before handlers.
- **Schema validation at the boundary:** Zod validates JSON input before data reaches the service.
- **Defense in depth:** Zod and Mongoose constraints both enforce shape/data, bcrypt protects passwords, JWT middleware verifies tokens, and role middleware authorizes privileged operations.
- **Least privilege and explicit role assignment:** server code assigns `customer`, `seller`, or `admin`; role is not accepted directly from registration input.
- **Role-based access control (RBAC):** `requireAdmin` and `checkRole` restrict controllers to permitted roles.
- **HttpOnly cookie-based sessions:** bearer tokens are not returned in auth success bodies; access/refresh tokens are stored in cookies.
- **Session tracking:** refresh sessions are tied to a user and random device ID.
- **Safe password handling:** plain passwords are never stored, and password fields are removed before auth responses.

These principles are more precise than simply calling the module MVC: it is a small modular/feature-oriented monolith with MVC-like and service-layer concepts.

### Auth validation

Registration Zod rules:

- `name`: trimmed string, 3–100 characters.
- `username`: trimmed string, 3–30 characters.
- `email`: trimmed valid email.
- `password`: at least 8 characters with lowercase, uppercase, digit, and special character `@$!%*?&`.
- `phoneNum`: exactly ten digits.

Login Zod rules require a valid email and a non-empty password. Complexity is not rechecked during login.

Auth middleware also rejects missing/non-object bodies and produces field-level Zod issue messages. Validated data is copied to `req.data`.

`src/validations/user.validation.js` is a duplicate legacy auth schema with a stricter login password rule. It is not imported by the active auth router.

### Auth routes

Active mount: `POST /api/auth/*`

| Method | Path | Middleware/operation |
|---|---|---|
| `POST` | `/api/auth/register` | Zod registration validation; creates customer |
| `POST` | `/api/auth/register/seller` | Zod registration validation; creates unapproved seller |
| `POST` | `/api/auth/register/admin` | Access JWT -> admin role -> Zod; creates admin |
| `POST` | `/api/auth/login` | Zod login validation |
| `POST` | `/api/auth/logout` | Access JWT |
| `POST` | `/api/auth/gen-new-access-token` | Refresh JWT |
| `POST` | `/api/auth/reset-password` | Access JWT; verifies old password, then sets new password |

No email, OTP, or external password-reset workflow is implemented by this module.

### Registration flow

1. Validation middleware checks and parses the body.
2. The controller chooses the role and approval state.
3. `registerAccount()` checks existing email and phone uniqueness.
4. Password is bcrypt-hashed with 12 salt rounds.
5. A Mongoose `User` document is created.
6. Password is removed from the returned plain object.
7. `ensureDeviceIdCookie()` reads or creates a UUID device ID.
8. `createSession()` creates a JWT pair and database session.

Customer: `role = customer`, `isApproved = true`.

Seller: `role = seller`, `isApproved = false`.

Admin: `role = admin`, `isApproved = true`, but route access requires an existing admin access token.

### Login flow

1. Zod login middleware validates email/password shape.
2. `loginAccount()` finds the user by email.
3. bcrypt compares the supplied password with the stored hash.
4. Password is removed from the returned plain object.
5. Device ID is ensured.
6. `createSession()` creates/replaces the refresh session and sets cookies.

The login response includes success, message, and role. It does not return tokens.

### Access and refresh tokens

`src/utils/cookies.utils.js` owns JWT creation and cookie operations.

Access token:

- Signed with `JWT_ACCESS_SECRET`.
- 15-minute expiry.
- Stored in `AccessToken` HttpOnly cookie.
- `sameSite: lax`.
- `secure` in production.

Refresh token:

- Signed with `JWT_REFRESH_SECRET`.
- 7-day expiry.
- Stored in `RefreshToken` HttpOnly cookie.
- `sameSite: lax`.
- `secure` in production.

Device ID:

- UUID random value.
- Stored in `deviceId` HttpOnly cookie.
- `sameSite: strict`.
- Cookie path: `/api/auth`.
- 365-day max age.
- Used to uniquely identify a session and upsert `Token`.

JWT payload contains `userid` and `role`. Middleware loads the current Mongoose user from `userid`, and returns a password-free user at `req.user`.

### Access-token middleware

`validateAccessToken`:

1. Reads `AccessToken` cookie.
2. Verifies it with `JWT_ACCESS_SECRET`.
3. Requires `userid` in the payload.
4. Loads the user and excludes password.
5. Attaches it to `req.user`.
6. Calls `next()`.

Missing/invalid/expired tokens return `401`. Database and unexpected errors return `500`.

### Refresh-token middleware

`validateRefreshToken`:

1. Reads `RefreshToken`.
2. Verifies it with `JWT_REFRESH_SECRET`.
3. Loads the user by payload `userid`.
4. Attaches password-free user data to `req.user`.

The refresh route calls `createSession()`, which currently generates a new access token and a new refresh token and replaces the MongoDB session for the current device.

The refresh middleware does not check that the refresh token matches the `Token` collection. That database session check is not currently implemented.

### Role middleware

`requireAdmin` allows only `req.user.role === "admin"` and is used for admin registration.

`checkRole` allows `admin` or `seller`. It is a legacy broad check: individual controllers also perform their own role checks.

### Logout flow

`validateAccessToken` loads `req.user`, then `logoutAccount()`:

1. Reads `deviceId` from the cookie.
2. Finds `{ userId: user._id, deviceId }`.
3. Deletes that session document.
4. Clears access, refresh, and device cookies.
5. Returns success.

Logout does not support clearing every session across all devices; it only clears the device session.

### Password reset flow

`POST /api/auth/reset-password` requires an access token.

1. Controller reads `oldPassword` and `newPassword` from `req.body`.
2. `compaireOldAndUserPassword()` compares old password with the stored bcrypt hash.
3. It rejects matching old/new passwords.
4. `setNewPassword()` hashes the new password and updates the user.

There is no Zod validation in this route and no revalidation of the new password's complexity inside the route.

## Access and session data contract

Auth success responses generally use:

```json
{
  "success": true,
  "message": "..."
}
```

Registration additionally includes `role`. Login additionally includes `role`. Tokens are delivered through HttpOnly cookies, not JSON.

Common error shape:

```json
{
  "success": false,
  "message": "...",
  "error": "..."
}
```

Validation errors include `errors: [{ field, message }]`.

## Image upload design

`src/config/multer.config.js` defines Multer memory-storage upload behavior:

- Maximum 2 MB.
- Allowed MIME types: JPEG, PNG, WebP.
- File available as `req.file` or `req.files[].buffer`.

`src/config/imagekit.config.js` constructs an ImageKit client from environment variables.

Expected upload usage:

- Product images upload to `/products`, maximum array count five.
- Header logo uploads to `/header`.
- Banner image uploads to `/banners`.

The process uploads the memory buffer directly and stores ImageKit `url` and `fileId` in MongoDB.

The legacy delete-product code attempts to delete ImageKit files, but that code is incomplete and not mounted.

## Legacy and inactive ecommerce routes

`src/routes/post.routes.js` defines the following route intent. It is not mounted in `src/app.js`.

Authentication/user:

- `GET /api/user/me`, access token required.
- Password forget route is commented out.

Admin:

- `POST /api/admin/sellers/:id/approval`
- `POST /api/admin/category/:id/approval`
- `GET /api/admin/get-sellers`
- `GET /api/admin/get-users`
- `POST /api/admin/generate-category`
- `POST /api/admin/generate-header`
- `POST /api/admin/generate-banner`

Seller:

- `POST /api/seller/upload-product`
- `PATCH /api/product/:id/update-details`
- Seller routes require access token and `checkRole`.

Public product/homepage:

- `GET /api/seller/:id/products`
- `GET /api/category/:id/products`
- `GET /api/product/:id`
- `GET /api/header`
- `GET /api/banner`

Because `post.routes.js` routes are inactive, these route paths should not be documented as live API behavior until `app.use("/api", apiRoutes)` is enabled and code issues are addressed.

## Legacy controller behavior

`src/controllers/` is not the auth module used by `/api/auth`.

- `auth.controller.js` contains `getMe` and an incomplete forget-password implementation.
- `admin.controller.js` manages seller approval, customer/seller listings, categories, and category approval.
- `seller.controller.js` creates products and updates product fields after verifying ownership.
- `product.controller.js` queries product lists/details and contains incomplete wishlist/delete implementations.
- `createHomepage.controller.js` creates or updates the header and creates banners.
- `getHomePage.controller.js` returns header and published banners.

The controllers mix HTTP concerns and persistence queries; they do not use a dedicated service layer like the auth module.

## Current database integrations

### MongoDB

This is the active and primary database. Mongoose models use it for all domain entities.

### Supabase/PostgreSQL

`src/supabseDb/connect.supabaseDb.js` creates a `pg.Pool` from `DATABASE_SUPABSE_URL`, exports a raw query helper and test function. It is not imported by `src/app.js` or used by any Mongoose model/controller. Do not describe Supabase as the active user/product store.

### Prisma

`prisma.config.ts` configures Prisma agent skills only. The project has no visible Prisma schema or generated Prisma usage. `@prisma/client` is installed but no active application code imports it.

## Error handling conventions

Most functions use local `try/catch` blocks and directly return JSON.

Typical status choices:

- `400`: invalid input or operation failure.
- `401`: missing/invalid/expired JWT or refresh token.
- `403`: authenticated but insufficient role/ownership.
- `404`: missing entity.
- `500`: unexpected server/database failure.

There is no global Express error-handling middleware. Route and controller code is responsible for catching expected and unexpected errors.

`src/utils/errors.utils.js` is only a console/error logging helper.

## Known implementation caveats

Treat these as facts, not as desired behavior:

- `src/app.js` does not mount `post.routes.js`, so its endpoints are inactive.
- The auth module and legacy auth/user validation/controller implementations are duplicated.
- The access and refresh middleware return `500` for database or unexpected failures.
- `server.js` does not await MongoDB connection before listening.
- The `validateRefreshToken` middleware does not verify that the refresh JWT matches a stored `Token` document.
- `setNewPassword` and registration safely return plain objects, but password reset does not enforce Zod complexity.
- Admin/seller controller code can repeat authorization checks even when middleware already checks role.
- Several legacy routes/controllers contain typos such bugs as `products.lenth` instead of `products.length`.
- One legacy admin update calls `findByIdAndUpdate(sellerUser, ...)` instead of `findByIdAndUpdate(sellerUser._id, ...)`.
- The forget-password controller references `user._id` without defining `user` and is explicitly incomplete.
- The delete-product controller references `Product` and `imagekitConfig` but does not import or define them correctly.
- The wishlist implementation is commented out.
- Banner `getBanner()` checks `if (!banner)`, but an empty Mongoose result is `[]`, so an empty list should be handled by length rather than truthiness.
- Header update does not delete or replace the previous ImageKit logo file before replacing it.
- Category and many response fields use inconsistent status codes and naming.
- `prisma.config.ts`, Supabase, Prisma, and legacy validation files are not the current MongoDB auth implementation.

## Safe modification guidance

### Before changing auth

- Modify `src/modules/auth/*`, not `src/controllers/auth.controller.js`, unless the request explicitly targets legacy routes.
- Keep route paths under `/api/auth`.
- Preserve password hashing and password removal behavior.
- Keep access/refresh secrets separate.
- Keep `userid` and `role` JWT payload names because middleware reads `decoded.userid`.
- Keep `req.data` for Zod-validated registration/login bodies.
- Keep `req.user` password-free for authenticated requests.
- Preserve the unique `{ userId, deviceId }` session behavior unless intentionally redesigning sessions.
- Do not accept role or approval fields from public registration input.
- Do not log access, refresh, or device tokens.

### Before adding ecommerce routes

- Decide whether to repair and mount `src/routes/post.routes.js` or create a newer module structure.
- Mount it deliberately in `src/app.js`, for example `/api` after auth, and verify middleware order.
- Reuse `validateAccessToken` and role middleware.
- Validate request bodies with Zod or existing schema patterns.
- Preserve seller ownership checks for updates and deletes.
- Verify category ObjectIds and seller ObjectIds through Mongoose or explicit validation.
- Upload image files through the memory-storage Multer middleware, then ImageKit.
- Store ImageKit `fileId` values so future deletion is possible.
- Test routes that become active; a route table should not be mounted simply for completeness.

### Before changing models

- Review both schema constraints and API assumptions.
- Avoid changing field names used by existing controllers.
- Use Mongoose refs consistently.
- Preserve password and token session indexes.
- Add migrations or backfill logic if changing stored field names or enum values.
- Keep passwords hashed and never return them in responses.

## Verified supplemental backend map

The following section is an additional, line-by-line snapshot of code that is active or absent in the current checkout. It should be read together with the sections above; if a statement below is more specific, use the supplemental statement for the current implementation.

### Complete file responsibility map

- `server.js`: process entry point. It loads the environment first, imports the Express app, starts the MongoDB connection, and calls `app.listen`.
- `src/app.js`: creates the Express app and mounts only:
  - `/api/auth` -> auth feature router.
  - `/api/header` -> header feature router.
  - The legacy `/api` route mount is commented out.
- `src/config/environment.config.js`: calls `dotenv.config()`, validates required environment variables, and exports `PORT`, `NODE_ENV`, JWT secrets, MongoDB URI, and ImageKit credentials.
- `src/config/imagekit.config.js`: constructs the shared ImageKit SDK client.
- `src/config/multer.config.js`: configures 2 MB memory uploads and JPEG/PNG/WebP filtering. It also exports `deleteImage(fileId)`.
- `src/mongodb/connect.mondoDb.js`: calls `mongoose.connect()` and logs success or failure.
- `src/supabseDb/connect.supabaseDb.js`: creates a PostgreSQL pool for `DATABASE_SUPABSE_URL`, but is not imported or mounted by active application code.
- `src/utils/cookies.utils.js`: signs JWTs and sets/clears HttpOnly cookies.
- `src/utils/password.utils.js`: bcrypt hash and compare helpers.
- `src/utils/errors.utils.js`: logs caught errors; it is a utility, not a global Express error handler.
- `src/middleware/auth.middleware.js`: Zod boundary middleware plus access/refresh authentication middleware.
- `src/middleware/role.middleware.js`: `requireAdmin` and the legacy `checkRole` admin/seller guard.
- `src/middleware/multer.middleware.js`: currently empty.
- `src/validations/user.validation.js`: duplicate legacy Zod auth schemas; not used by active auth routes.

### Package and tooling behavior

`package.json` declares CommonJS Node code:

- `npm run dev` runs `nodemon server.js`.
- `npm test` is still a placeholder and exits with an error.
- Postinstall runs `prisma skills sync || exit 0`; this only asks Prisma tooling to synchronize agent skills and does not start or configure a Prisma database.
- The backend has no Prisma schema or Prisma application import.
- `@prisma/client`, `prisma`, `pg`, and Supabase PostgreSQL code are dependencies/helpers, but active persistence is Mongoose/MongoDB.

### Active header module

The second active feature router is `src/modules/header/header.routes.js`, mounted at `/api/header`:

| Method | Path | Middleware/handler |
|---|---|---|
| `POST` | `/api/header` | access JWT -> admin RBAC -> Multer single `logo` upload -> Zod validation -> create/update service |
| `GET` | `/api/header` | public header lookup |

Header design:

1. `validateAccessToken` verifies `AccessToken` and loads a password-free `req.user`.
2. `requireAdmin` permits only `req.user.role === "admin"`.
3. `uploadImgMulter.single("logo")` receives the logo in memory and applies the shared size/MIME rules.
4. `headerValidationMiddleware` requires `searchPlaceholder`, `registerLabel`, `navLinks`, and `authLinks`, then validates them with Zod.
5. `headerCreateService` currently calls `HeaderModel.findOneAndUpdate({}, data, { new: true, upsert: true })`.
6. `headerGetService` calls `HeaderModel.findOne({})`.

Header Zod rules:

- `searchPlaceholder`: trimmed string, 1–50 characters, default `"Search products..."`.
- `registerLabel`: trimmed string, 1–20 characters, default `"Register"`.
- `navLinks`: array of 2–5 objects.
- Each nav link requires a label, internal path, integer non-negative order, and boolean `isVisible`.
- `authLinks`: exactly three objects.
- Auth keys must be exactly `login`, `registerCustomer`, and `registerSeller`, with no duplicate keys.
- Internal paths must begin with `/` and must not begin with `//`.

The `Header` Mongoose schema reinforces these constraints and stores a singleton key (`"main"`), logo URL/file ID, search placeholder, nav links, register label, and auth links.

Current header implementation caveats:

- The route accepts a logo file, but `headerCreateService` does not upload `req.file` or store `logo.url`/`logo.fileId`.
- Therefore, use the legacy homepage header controller or fix the header module before expecting logo replacement in this active route.
- `headerValidationMiddleware` is synchronous from the caller's perspective but throws plain `Error` instances for missing/invalid data instead of returning a consistent JSON response. Express 5 will forward thrown errors, but no global error middleware formats it.
- Multipart fields for `navLinks` and `authLinks` are commonly submitted as JSON strings. The active middleware currently passes these values directly to Zod, so request parsing and Zod coercion must be handled deliberately before upload clients call this route.
- The service updates the first matching header document but the schema has a singleton key. `singletonKey` should be used in future updates to make single-document intent explicit.
- The controller declares `role = req.user.role` but does not use it because the route already protects the operation.

### Exact auth request flow

For registration:

```text
POST /api/auth/register or /register/seller
  -> validateRegisterMiddleware
  -> registerUser/registerSeller controller
  -> registerAccount
  -> uniqueness queries
  -> bcrypt hash
  -> User.create
  -> ensureDeviceIdCookie
  -> createSession
  -> set AccessToken, RefreshToken, deviceId cookies
```

For login:

```text
POST /api/auth/login
  -> validateLoginMiddleware
  -> login controller
  -> loginAccount
  -> User.findOne(email)
  -> bcrypt.compare
  -> ensureDeviceIdCookie
  -> createSession
  -> set HttpOnly cookies
```

For protected requests:

```text
cookie AccessToken
  -> validateAccessToken
  -> jwt.verify(JWT_ACCESS_SECRET)
  -> user lookup with "-password"
  -> req.user
  -> next()
```

For refresh:

```text
cookie RefreshToken
  -> validateRefreshToken
  -> jwt.verify(JWT_REFRESH_SECRET)
  -> user lookup with "-password"
  -> req.user
  -> createSession
  -> replace both JWT cookies and upsert MongoDB Token
```

For logout:

```text
cookie AccessToken + deviceId
  -> validateAccessToken
  -> logoutAccount
  -> delete Token matching userId/deviceId
  -> clear AccessToken, RefreshToken, and deviceId cookies
```

For password reset:

```text
cookie AccessToken
  -> validateAccessToken
  -> resetPassword
  -> read oldPassword/newPassword from req.body
  -> compare old password
  -> reject equal old/new passwords
  -> bcrypt hash new password
  -> findByIdAndUpdate
```

### Auth implementation-specific details

- `loginAccount` throws `AUTH_MESSAGES.USER_NOT_EXIT`, but that constant is not declared in `auth.constants.js`; JavaScript resolves an undefined message, so the not-found login branch should be corrected to a declared constant before relying on that response text.
- The access middleware contains `console.log("Access token : ", accessToken)`. This exposes a bearer secret in server logs and should be removed; never add token logging elsewhere.
- The password reset controller logs the old-password comparison and the hash; remove these logs and avoid logging password-derived values.
- `setNewPassword` logs the generated bcrypt hash.
- The access middleware logs middleware start/end markers and catches JWT errors while also converting all database/errors to `500`.
- Admin registration is protected as access-token + `requireAdmin`, not public registration.
- Public seller registration creates `isApproved: false`; approval is a separate legacy admin operation.
- Public customer registration creates `isActive: true` and `isApproved: true`.
- Registration and login strip `password` from plain Mongoose objects before controllers return/sessions receive the user.
- Device IDs are random UUIDs and are scoped to the `/api/auth` cookie path.
- The 365-day device cookie may live beyond the 7-day refresh token/session TTL.
- Refresh middleware verifies the JWT signature and user existence but does not compare it against the stored `Token.refreshToken`.
- Logout deletes only the current `{ userId, deviceId }` record.
- Password reset has no Zod complexity validation and currently accepts a weak `newPassword` as long as it differs from the old password.
- `oldPassword == newPassword` uses loose string equality; use strict equality unless data coercion is explicitly intended.
- Seller approval and legacy admin controllers can expose password hashes because they sometimes return Mongoose seller/user documents without selecting/removing `password`.

### Mongoose model and relationship summary

- `User` 1:N refresh `Token` via `userId`.
- `Seller User` 1:N `Product` via `Product.seller`.
- `Category` 1:N `Product` via `Product.category`.
- `User`/`Product` form wishlist records through `Wishlist.user` and `Wishlist.product`; wishlist API logic is unfinished.
- `Header` is conceptually singleton; `singletonKey` is `"main"` and unique.
- `Banner` is independent of header and has `draft`/`published` status.
- `Product.images` is an array of `{ url, fileId }`, minimum 1 and maximum 5.
- `Token` has a unique compound index and TTL deletion.
- The model field `require` is misspelled in several places (`require: true` instead of `required: true`) in legacy schemas; Mongoose may ignore this and allow missing values. Do not rely on those misspellings as validation.

### Legacy `/api` code: known but inactive

`src/routes/post.routes.js` and `src/controllers/*` are code for the ecommerce/admin/seller surface, but `src/app.js` comments out `app.use("/api", apiRoutes)`. The following are therefore not active HTTP endpoints in the current app:

- User: `GET /api/user/me`, incomplete forget-password route.
- Admin: seller approval, category approval, seller/customer listing, category creation, legacy header creation, legacy banner creation.
- Seller: product creation, product detail update.
- Public: product by seller/category, product by ID, header, banners.

Legacy router caveats:

- `module.exports = apiRoutes` occurs before several later route registrations in `post.routes.js`; while the shared Router object still receives later registrations, keep route declarations in the intended order and avoid inserting export/require patterns mid-file.
- `checkRole` permits either seller or admin, even for endpoints that then add stricter admin/seller checks.
- Admin listing and approval code can return password-bearing documents.
- Seller approval uses `findByIdAndUpdate(sellerUser, ...)` in the unapproved branch; pass `sellerUser._id` consistently.
- The product delete controller references undeclared `Product` and `imagekitConfig` and is not exported for use by the active app.
- Product list handlers contain `products.lenth === 0` instead of `products.length === 0`.
- `getProduct` checks `products.lenth` instead of handling `null`.
- Wishlist is commented and incomplete.
- Legacy forget-password references an undefined `user` and is not a secure reset flow.
- Legacy homepage header update does not delete the old ImageKit logo before replacing it.
- Banner lookup checks the array truthiness rather than `banner.length === 0`.
- Legacy category code has no try/catch around some category lookup/update paths and can dereference a missing category.
- Legacy seller product creation does not enforce seller approval and does not validate category existence in one place.

### Safe request testing checklist

Before changing auth or adding routes, verify:

1. `.env` contains every required variable listed above.
2. MongoDB is reachable before expecting auth sessions.
3. CORS origin matches `FRONTEND_URL`.
4. Auth requests send and retain HttpOnly cookies.
5. Registration and login clients send JSON, not multipart data.
6. Admin registration uses an existing admin's access cookie.
7. Device ID remains stable across login/logout/refresh for the same browser/device.
8. Protected routes read `req.user`, not the JWT payload directly.
9. Uploaded files satisfy MIME type and 2 MB limits.
10. Legacy route changes are mounted only after fixing and testing their middleware/controller dependencies.

### Recommended extension pattern

For new backend features, prefer a feature-oriented structure matching `src/modules/auth` and `src/modules/header`:

- `feature.routes.js`: Express route composition and middleware order.
- `feature.middleware.js`: request/auth boundary behavior.
- `feature.validation.js`: Zod schemas.
- `feature.controller.js`: HTTP parsing and response mapping.
- `feature.service.js`: domain/business operations.
- Shared `model/*.js`: only Mongoose persistence definitions.
- Shared `middleware/*.js`: cross-feature authentication/RBAC.
- Shared `utils/*.js`: cookies, password hashing, and common helpers.

Do not create Prisma/Supabase/MongoDB parallel implementations unless the persistence model is intentionally migrated across the whole application. For auth changes, keep MongoDB Mongoose and the existing JWT/cookie/device-session contract until a deliberate session redesign is approved.
