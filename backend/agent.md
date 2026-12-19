# Backend Agent Guide

## Seller API implementation log

The active seller product endpoint is:

- `GET /api/products/:id/seller-active-products`
- It now:
  - verifies only the route parameter shape through Express/Mongoose;
  - queries products with both `seller == :id` and `isActive == true`;
  - populates `category.categoryType`;
  - returns the active products in `response.products`.

Change made for the seller dashboard/storefront implementation:

- Fixed `getSellerActiveProducts` in `products.controller.js` to include `products` in the
  success response instead of only returning a success message.
- Updated `fetchSellerActiveProducts` in `products.service.js` to return active products only.
- Fixed product content update and delete responses to report `success: true/false`
  consistently.

Remaining seller API gaps:

- There is no authenticated “my all products” endpoint. The existing public active-seller
  endpoint can list active products only. Do not use `GET /api/products` to infer ownership.
- There is no seller profile update endpoint. Store name, store description, logo, banner,
  and public contact editing should not be implemented until an authorized route exists.

## Purpose

This file is the source-of-truth engineering guide for the backend in `backend/`. It describes the code as it is currently implemented, not as an intended or fully finished ecommerce system.

Use this guide to:

- trace an HTTP request from `server.js` through Express, middleware, controllers, services, and Mongoose;
- add or modify a feature in the existing directory structure;
- understand authentication, authorization, cookies, and device sessions;
- distinguish active routes from legacy or currently non-working code;
- avoid exposing passwords or tokens and avoid breaking established field names.

Never treat legacy code under `src/controllers/` or `src/routes/post.routes.js` as active merely because it exists. The active application routers are mounted in `src/app.js`.

## Quick summary

- Runtime: Node.js CommonJS, Express 5.
- Main persistence: MongoDB through Mongoose 9.
- Authentication: bcrypt password hashing, access/refresh JWTs, HttpOnly cookies, per-device refresh-session records.
- Validation: Zod in the auth/header/product/banner feature modules; some middleware is not Zod-based.
- Uploads: Multer memory storage and ImageKit remote storage.
- Architecture: feature-oriented modules for auth, header, banner, category, products, seller, and admin, plus older legacy controllers/routes.
- Database helpers: Supabase/PostgreSQL and Prisma dependencies exist, but they are not the active application database.

## Runtime entry flow

```text
process
  -> backend/server.js
  -> src/config/environment.config.js
  -> src/app.js
  -> Express middleware
  -> mounted feature router
  -> route middleware
  -> controller
  -> service
  -> Mongoose model / ImageKit / MongoDB
```

### `server.js`

`server.js`:

1. imports `src/config/environment.config.js`;
2. imports `src/app.js`;
3. imports `src/mongodb/connect.mondoDb.js`;
4. calls `connectDb()`;
5. calls `app.listen(PORT)`.

The MongoDB connector is async, but `server.js` does not await it before listening. HTTP startup can therefore begin while MongoDB is still connecting.

The startup `try/catch` only surrounds `connectDb()` and `app.listen(...)` in a synchronous-looking block. Errors from the async connector are handled inside `connectDb()` itself.

### `src/app.js`

The app applies middleware in this order:

1. CORS with `FRONTEND_URL` or `http://localhost:3000`, credentials enabled.
2. A second CORS middleware with the exact `FRONTEND_URL` value, credentials enabled, explicit JSON/Authorization headers, and GET/POST/PATCH/PUT/DELETE/OPTIONS methods.
3. `express.json()`.
4. `express.urlencoded({ extended: true })`.
5. `cookieParser()`.
6. feature routers.

If `FRONTEND_URL` is unset, the second CORS middleware receives `origin: undefined` while the first middleware falls back to `http://localhost:3000`. This means the effective CORS behavior is currently duplicated and should be simplified to one explicit configuration.

Active mounts:

| Mount | Router |
|---|---|
| `/api/auth` | `src/modules/auth/auth.routes.js` |
| `/api/header` | `src/modules/header/header.routes.js` |
| `/api/banner` | `src/modules/banner/banner.routes.js` |
| `/api/admin` | `src/modules/admin/admin.routes.js` |
| `/api/products` | `src/modules/products/products.routes.js` |
| `/api/categories` | `src/modules/category/category.routes.js` |
| `/api/seller` | `src/modules/seller/seller.routes.js` |

The legacy import and mount for `src/routes/post.routes.js` are still present only as comment in the app. The `/api` legacy router is not active.

There is no global Express error-handling middleware. Controllers and middleware generally catch or construct their own responses.

## Backend directory map

```text
backend/
├── agent.md
├── .gitignore
├── package.json
├── package-lock.json
├── prisma.config.ts
├── server.js
├── src/
 │   ├── app.js
 │   ├── config/
 │   │   ├── environment.config.js
 │   │   ├── imagekit.config.js
 │   │   └── multer.config.js
 │   ├── controllers/              # Legacy/inactive controller implementations
 │   ├── middleware/
 │   │   ├── auth.middleware.js     # Body validation, lookup, and JWT middleware
 │   │   ├── files.middleware.js    # Multer memory upload helper
 │   │   ├── multer.middleware.js   # Currently empty
 │   │   └── role.middleware.js     # RBAC middleware
 │   ├── model/                     # Active Mongoose schemas
 │   ├── modules/                   # Active feature-oriented implementation
 │   │   ├── admin/
 │   │   ├── auth/
 │   │   ├── banner/
 │   │   ├── category/
 │   │   ├── customer/              # Present but empty/unmounted
 │   │   ├── header/
 │   │   ├── products/
 │   │   └── seller/
 │   ├── mongodb/
 │   │   └── connect.mondoDb.js
 │   ├── routes/
 │   │   └── post.routes.js         # Legacy route table, not mounted
 │   ├── utils/
 │   │   ├── cookies.utils.js
 │   │   ├── errors.utils.js
 │   │   ├── imagekit.utils.js
 │   │   └── password.utils.js
 │   └── validations/
 │       └── user.validation.js     # Legacy duplicate auth schema
└── view/
    └── otpEmailSend.ejs           # Nodemailer OTP email template
```

## Module pattern

The preferred implementation pattern for a feature is:

```text
feature.routes.js
  -> feature.middleware.js
  -> feature.controller.js
  -> feature.service(s).js
  -> src/model/*.js
```

Responsibilities:

- `.routes.js`: compose HTTP methods and middleware.
- `.middleware.js`: authentication-adjacent request checks, file parsing, lookup checks, or boundary validation.
- `.validation.js`: Zod or other input schema definitions.
- `.controller.js`: read request values, call services, map domain failures to HTTP responses.
- `.service.js`/`.services.js`: business logic and database/ImageKit operations.
- `src/model/*.js`: Mongoose schema and persistence constraints.

Not every module follows this pattern perfectly. Banner, product, and auth code contain known inconsistencies and direct console logging.

## Package scripts and dependencies

The package is CommonJS (`"type": "commonjs"`).

Available scripts:

- `npm run dev` -> `nodemon server.js`.
- `npm test` -> placeholder that exits with an error.

There is no application build script.

Important dependencies:

- `express`
- `mongoose`
- `bcrypt`
- `jsonwebtoken`
- `cookie-parser`
- `cors`
- `multer`
- `zod`
- `imagekit`
- `nodemailer` and `ejs` for OTP email rendering/delivery
- `pg`
- `dotenv`
- `@prisma/client` and `prisma`

Prisma has a configuration file, but no application schema or active Prisma imports. PostgreSQL dependencies are present but are not used by active application code; MongoDB/Mongoose is the active persistence layer.

## Environment variables

`src/config/environment.config.js` loads `.env` and throws on missing required values:

- `PORT`
- `NODE_ENV`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_SECRET`
- `MONGODBURL`
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_URL_ENDPOINT_URL`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USER`
- `EMAIL_PASSWORD`
- `EMAIL_FROM`
- `ENCRYPTION_METHOD`

Additional direct environment reads:

- `FRONTEND_URL` in `src/app.js`, with fallback `http://localhost:3000`;
- optional `APP_NAME` in `modules/auth/utils/email.utils.js`, with an email-template fallback.

Do not log or commit secrets. `.env` is environment-specific configuration and must remain untracked.

## MongoDB and Mongoose

MongoDB connects through `mongoose.connect(configData.MONGO_URI)`, where `MONGO_URI` comes from `MONGODBURL`.

The active Mongoose models are:

| Model | Collection purpose |
|---|---|
| `User` | Customer, seller, and admin accounts |
| `Token` | Refresh session for a user and device |
| `PasswordReset` | OTP-based password-reset request and lifecycle |
| `Product` | Seller catalog products |
| `Category` | Product categories |
| `Header` | Singleton homepage header |
| `Banner` | Homepage banners |
| `Wishlist` | User/product wishlist relation |

### `User`

Fields and constraints:

- `name`: trimmed string, minimum 3, maximum 100; the Mongoose name `required` keyword is misspelled as `require` in the current schema.
- `username`: required, unique, trimmed, 3–100 characters.
- `email`: required, unique, lowercased, minimum 5 characters.
- `password`: required string storing a bcrypt hash.
- `phoneNum`: required, unique, exactly 10 digits.
- `role`: `customer`, `seller`, or `admin`, default `customer`.
- `isActive`: boolean, default `false`.
- `isApproved`: boolean, default `false`.
- timestamps enabled.

Auth registration overrides account flags in service/controller code:

- customer: `isActive: true`, `isApproved: true`;
- seller: `isActive: true`, `isApproved: false`;
- admin: `isActive: true`, `isApproved: true`.

Admin registration is not public: it requires an existing admin access token.

Never return `password` in API data. Select it out or copy Mongoose objects while excluding it.

### `Token`

The refresh session schema stores:

- `userId`, reference to `User`;
- `deviceId`;
- `refreshTokenHash`;
- `expiresAt`;
- `userAgent`;
- `ipAddress`;
- timestamps.

Indexes:

- unique compound index `{ userId, deviceId }`;
- TTL index on `expiresAt`.

MongoDB TTL deletion is asynchronous. `createSession()` upserts the same user/device pair and replaces `refreshTokenHash`. The stored value is SHA-256 of the raw refresh JWT, never the raw refresh JWT.

### `PasswordReset`

The active OTP reset flow stores one request per user/device/user-agent/IP combination. Records include an opaque `resetRequestId`, bcrypt-hashed OTP, five-minute expiry, attempt count, `isOtpVerified`, and `consumedAt`. Verification marks the record verified; the final password-reset service marks it consumed in a MongoDB transaction with the password update and deletion of that user's `Token` rows. The model also declares a TTL index on `expiresAt`; TTL cleanup is asynchronous.

### `Product`

Fields:

- `productName`, 3–150 characters;
- `description`, maximum 5000 characters;
- `price`, non-negative number;
- `stock`, non-negative integer;
- `category`, required `Category` ObjectId;
- `seller`, required `User` ObjectId;
- `images`, 1–5 objects containing `url` and `fileId`;
- `isActive`, default `true`;
- timestamps.

The seller field is set to the authenticated user's `_id` during active product creation.

### `Header`

The header is conceptually a singleton with `singletonKey: "main"`.

Stored fields:

- logo `{ url, fileId }`;
- `searchPlaceholder`;
- `registerLabel`;
- nav-link label/path/order/visibility;
- three auth links for `login`, `registerCustomer`, and `registerSeller`.

### `Banner`

Stored fields:

- title;
- description;
- image `{ url, fileId }`;
- button text/link;
- status `draft` or `published`;
- timestamps.

At most five banners are enforced by a route middleware count check.

### `Category`

Fields:

- unique `categoryType`;
- `description`;
- `isApprove`, default `true`;
- timestamps.

Several Mongoose validation keywords are misspelled as `require` in this model and should not be treated as reliable required-field enforcement. Add `required: true` if fixing the schema.

### `Wishlist`

Links a `User` to a `Product` using Mongoose ObjectId references.

The wishlist API implementation is unfinished/commented out. Do not claim it is an active endpoint.

## Authentication design and principles

The auth module in `src/modules/auth/` uses a modular, feature-oriented layered design:

- **Separation of concerns:** routes compose HTTP behavior, middleware validates/authenticates, controllers translate HTTP, services implement business logic, and Mongoose persists state.
- **Single responsibility:** registration, login, refresh, logout, password reset, and session creation are separate functions.
- **Feature encapsulation:** auth-specific constants, schemas, routes, controllers, and services stay in `modules/auth`.
- **Middleware composition:** route handlers run validation and authentication middleware before controllers.
- **Boundary validation:** Zod validates registration/login payload shape before services receive it.
- **Atomic state transitions:** OTP attempt increments and verification-state changes use conditional MongoDB updates; final forgot-password completion uses a Mongoose transaction.
- **Defense in depth:** Zod/Mongoose constraints, bcrypt, JWT verification, and role middleware provide separate checks.
- **Least privilege:** registration server code assigns role and approval values; public input cannot set them.
- **Explicit RBAC:** `requireAdmin`, `requireSeller`, `isownerOrAdmin`, and `checkRole` protect role-sensitive operations.
- **Dual-token sessions:** access JWTs are transported by the `Authorization: Bearer <token>` header; refresh JWTs are stored in the `RefreshToken` HttpOnly cookie.
- **Per-device session tracking:** UUID device IDs identify refresh-session rows.
- **Password safety:** passwords are bcrypt-hashed and excluded from normal auth user objects.

This is a service-layer variation of MVC-like modular architecture inside a CommonJS monolith, not clean architecture or a microservice. There is no repository or dependency-injection layer: active services call Mongoose models directly. Controllers and middleware are the HTTP boundary; services own most feature operations and persistence calls.

## Auth constants and validation

Registration Zod rules:

- `name`: trimmed string, 3–100 characters;
- `username`: trimmed string, 3–30 characters;
- `email`: trimmed valid email;
- `password`: at least 8 characters and uppercase, lowercase, digit, plus one of `@$!%*?&`;
- `phoneNum`: exactly ten digits.

Login Zod rules:

- valid email;
- non-empty password.

Login intentionally does not reapply password complexity. Auth middleware validates `req.body` is a non-array JSON object and stores parsed values at `req.data`. Validation errors are mapped to `{ field, message }`.

The forgot-password routes also validate email, six-digit numeric OTP, and new passwords using the registration password-complexity rules. `validatePasswordMiddleware` accepts `newPassword` (and currently also a legacy `password` alias), normalizes the validated value to `req.data.newPassword`.

`src/validations/user.validation.js` is a legacy duplicate and is not used by active auth routes.

## Auth routes

Mounted under `/api/auth`:

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| POST | `/register` | register Zod validation | create customer |
| POST | `/register/seller` | register Zod validation | create unapproved seller |
| POST | `/register/admin` | access JWT -> admin RBAC -> register Zod validation | create admin |
| POST | `/login` | login Zod validation | authenticate account |
| POST | `/logout` | refresh JWT | delete current-device session and clear cookies |
| POST | `/gen-new-access-token` | refresh JWT | create a replacement token session |
| POST | `/reset-password` | access JWT | compare old password and set new hash |
| GET | `/me` | access JWT | return the password-free authenticated user |
| POST | `/send-otp` | email Zod validation | start forgot-password flow |
| POST | `/verify-otp` | OTP Zod validation -> reset-request lookup -> user lookup | verify the reset OTP |
| POST | `/generate-new-password` | password Zod validation -> verified reset-request lookup -> user lookup | atomically update password, consume request, and invalidate refresh sessions |

The `GET /api/auth/me` route is active and reads `req.user` attached by the access middleware.

Forgot-password currently has a significant implementation defect: `generateAndSendOtp()` generates and emails an OTP but returns `true`, while `forgotPasswordOtp()` treats that result as the OTP and passes it to `saveOtpInDb()`. The service then tries to bcrypt-hash that boolean. The known-account send flow therefore does not reliably persist a usable OTP. The unknown-account path returns a generic success message and a random request ID without creating a reset record. Do not describe the send flow as fully working until that return value and persistence chain are corrected.

## Registration flow

```text
POST /api/auth/register or /register/seller
  -> validateRegisterMiddleware
  -> registerUser or registerSeller
  -> registerAccount
  -> find existing email
  -> find existing phone number
  -> bcrypt genSalt(12) / hash
  -> User.create
  -> remove password from plain user
  -> ensure deviceId cookie
  -> createSession
  -> set RefreshToken and deviceId cookies
  -> return accessToken in the JSON body
```

Public customer and seller registration are handled without role input. The controller, not the request body, chooses the role and approval flag.

## Login flow

```text
POST /api/auth/login
  -> validateLoginMiddleware
  -> login controller
  -> loginAccount
  -> User.findOne({ email })
  -> bcrypt.compare
  -> remove password
  -> ensure deviceId cookie
  -> createSession
  -> set refresh and device cookies
  -> return accessToken in the JSON body
```

Login, registration, refresh, and admin/seller registration controllers return `accessToken` in JSON. `createSession()` does not call `setAccesstoken()` in the current implementation, so the access token is not currently set as an `AccessToken` cookie. Clients must use the returned JSON access token as `Authorization: Bearer <token>`.

## JWT and cookie contract

### Access token

- JWT secret: `JWT_ACCESS_SECRET`;
- expiry: 15 minutes;
- transport: `Authorization: Bearer <accessToken>`;
- no access-token cookie is set by `createSession()` in the current code;
- `setAccesstoken()` exists but is commented out at its call site.

JWT payload contains `userid` and `role`.

### Refresh token

- JWT secret: `JWT_REFRESH_SECRET`;
- expiry: 7 days;
- cookie name: `RefreshToken`;
- HttpOnly;
- `sameSite: lax`;
- `secure: true` only in production;
- cookie max age: 7 days.

### Device ID

- UUID v4 generated with `node:crypto`;
- cookie name: `deviceId`;
- HttpOnly;
- `sameSite: strict`;
- cookie path: `/`;
- max age: 365 days.

The implementation sets device cookie path `/`, not `/api/auth`.

The 365-day cookie can outlive the 7-day refresh token and database TTL.

## Access-token middleware

`validateAccessToken`:

1. reads `Authorization: Bearer <token>` from the request header;
2. verifies with `JWT_ACCESS_SECRET`;
3. requires `decoded.userid`;
4. loads the user with `.select("-password")`;
5. attaches password-free `req.user`;
6. calls `next()`.

Missing/invalid/expired tokens return 401. Unexpected database or middleware errors return 500.

## Refresh-token middleware

`validateRefreshToken`:

1. reads `RefreshToken`;
2. verifies with `JWT_REFRESH_SECRET`;
3. requires `userid`;
4. loads the user without password;
5. attaches `req.user`;
6. calls `next()`.

The middleware does not hash the presented refresh token or compare it to `Token.refreshTokenHash`, and it does not verify the `deviceId` against the session record. It is therefore signature/user verification, not a complete database-backed session check.

## Session creation

`createSession(user, req, res, deviceId)`:

1. calls `generateToken({ userid: user._id, role: user.role, deviceId })`;
2. computes refresh expiry as now plus 7 days;
3. hashes the raw refresh JWT with SHA-256;
4. upserts `{ userId: user._id, deviceId }`;
5. stores `refreshTokenHash`, expiry, user agent, and IP;
6. sets the refresh cookie;
7. returns the raw access token to the controller.

The refresh controller passes `ensureDeviceIdCookie(res, req)` to `createSession()`, so it preserves an existing device ID or creates one before replacing the session.

## Logout flow

```text
cookie RefreshToken + cookie deviceId
  -> validateRefreshToken
  -> logoutAccount
  -> find { userId: req.user._id, deviceId }
  -> delete that Token document
  -> clear refresh and device cookies
```

Logout only ends the current device. It does not clear all sessions for a user.

## Password reset flow

`POST /api/auth/reset-password`:

1. access JWT middleware sets password-free `req.user`;
2. controller reads `oldPassword` and `newPassword`;
3. bcrypt compares old password;
4. rejects old and new passwords if loosely equal;
5. bcrypt hashes the new password;
6. updates the user password.

This route has no Zod complexity validation. It does not enforce registration complexity rules and can accept a weak new password that is not equal to the old password.

### Forgot-password OTP lifecycle

The intended route sequence is:

```text
POST /api/auth/send-otp
  -> validateEmailMiddleware stores parsed email in req.data
  -> forgotPasswordOtp looks up the user
  -> for a matching user: generate and email OTP, then upsert a PasswordReset record
  -> respond with generic message and requestId

POST /api/auth/verify-otp
  -> validateOtpMiddleware
  -> findresetRequest checks request existence, expiry, attempt limit, and state
  -> findUserById attaches the user
  -> updateOtpAttempts atomically increments attempts with $inc and a attempts < 5 guard
  -> verifyOtp compares the submitted OTP with otpHash
  -> verifyOtpService atomically sets isOtpVerified = true

POST /api/auth/generate-new-password
  -> validatePasswordMiddleware exposes validated req.data.newPassword
  -> findresetRequest requires isOtpVerified and consumedAt === null
  -> findUserById attaches the user
  -> completePasswordReset starts a MongoDB transaction:
       hash/update user password
       set consumedAt only if this verified request is still unconsumed
       delete all Token rows for that user
  -> commit all changes together, or roll them back on failure
```

`isOtpVerified` and `consumedAt` represent different states: verification leaves `consumedAt` null; successful password reset sets it. The conditional consumption update prevents two reset requests from consuming the same request concurrently. Transactions require a MongoDB replica set or sharded cluster; a standalone MongoDB deployment cannot run this completion transaction.

OTP email transport and HTML rendering are implemented by `modules/auth/utils/email.utils.js` and `view/otpEmailSend.ejs`, using the required SMTP environment variables. The current controller does not return the OTP in its response. The generic success message reduces direct email enumeration, although the registered-account path can still expose implementation failures differently until its send/persist error path is corrected.

## Role middleware

`requireAdmin`:

- allows only `req.user.role === "admin"`;
- returns 403 otherwise.

`requireSeller`:

- allows only `req.user.role === "seller"`.

`isownerOrAdmin`:

- allows the owner of the referenced user ID or an admin.

`checkRole`:

- allows either `admin` or `seller`;
- it is broader and legacy-oriented.

Because middleware and controller authorization can overlap, add checks consistently and avoid granting privileges through a broad check alone.

## Active feature route reference

### Header

Mount: `/api/header`

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| POST | `/` | access JWT -> admin -> logo Multer upload -> header Zod validation | create/update singleton header |
| GET | `/` | none | fetch header |

Header middleware parses JSON-string `navLinks` and `authLinks` arrays. Logo upload uses the shared 2 MB JPEG/PNG/WebP Multer configuration.

The current `headerCreateService`:

- reads `req.validatedHeader`;
- looks up `{ singletonKey: "main" }`;
- uploads a new logo if `req.file` exists;
- falls back to the existing logo;
- rejects when no logo exists;
- upserts `{ singletonKey: "main" }`;
- deletes the previous ImageKit logo file after successful replacement.

The active route therefore currently does support logo upload in the service despite older guide text claiming otherwise.

Header update caveats:

- `headerValidationMiddleware` parses string array fields and Zod-validates them;
- nav links require 2–5 entries;
- auth links require exactly 3 entries with unique keys;
- internal paths must begin with `/` and not `//`.

### Banner

Mount: `/api/banner`

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| POST | `/create-banner` | access JWT -> admin -> max-five check -> banner image -> Zod validation | create banner |
| GET | `/all-banners` | access JWT -> admin | fetch all banners |
| GET | `/` | none | fetch published banners |
| PATCH | `/update-banner-content/:id` | access JWT -> admin -> find banner -> banner image Multer -> Zod | update content |
| PATCH | `/update-banner-image/:id` | access JWT -> admin -> find banner -> image upload | replace image |
| DELETE | `/delete-banner/:id` | access JWT -> admin -> find banner | delete banner and ImageKit file |

Banner Zod fields:

- title;
- description;
- optional `buttonText`, default `Shop Now`;
- optional internal `buttonLink`, default `/products`;
- optional status `draft` or `published`, default `draft`.

Banner image folder: `/banner`.

Update-image flow uploads the replacement first, updates MongoDB, then deletes the old ImageKit file.

Create-flow code cleans up an uploaded ImageKit file if MongoDB creation fails.

Delete-flow code deletes MongoDB then ImageKit.

### Category

Mount: `/api/categories`

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| POST | `/create-category` | access JWT -> admin -> category validation | create category |
| DELETE | `/delete-category/:id` | access JWT -> admin | delete category |
| GET | `/` | none | fetch categories |

The category middleware imports Zod but calls `.validate(...)`, a Joi-style method. Zod schemas do not provide `.validate(...)`, so this middleware may fail instead of validating. The route should use `safeParse(...)` or `parse(...)`.

Category creation explicitly sets `isApprove: true`.

### Product

Mount: `/api/products`

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| POST | `/create-product` | access JWT -> seller -> upload 1–5 images -> Zod-style validation | create product |
| GET | `/` | none | fetch active products |
| PATCH | `/:id/update-product-content` | access JWT -> owner check -> product validation | update content |
| PATCH | `/:id/update-product-image` | access JWT -> owner check -> upload 1–5 images | replace product images |
| DELETE | `/:id/delete-product` | access JWT -> owner check | delete product and ImageKit images |
| GET | `/:id/seller-active-products` | none | fetch a seller's products |

Ownership middleware verifies `product.seller === req.user.id`.

The create flow:

1. uploads files to ImageKit;
2. creates product with authenticated `_id` as seller;
3. stores `{ url, fileId }` for each image.

The update-image and delete flows delete existing ImageKit files before or during MongoDB operations. They do not fully guarantee rollback if one ImageKit deletion or database write fails.

The route file declares the delete route twice. Express executes matching route definitions once; the duplicate should be removed.

`getSellerActiveProducts` does not return the service result in the controller; it only returns a success message.

### Seller

Mount: `/api/seller`

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| GET | `/any/:id` | access JWT -> owner-or-admin | fetch seller account |
| GET | `/:id` | none | fetch approved/active seller |

Public seller lookup rejects an account unless `isApproved` and `isActive` are true.

Seller service lookups require `role === "seller"`.

### Admin

Mount: `/api/admin`

| Method | Path | Middleware | Purpose |
|---|---|---|---|
| GET | `/get-all-sellers` | access JWT -> admin | list sellers |
| GET | `/get-seller/:id` | none | fetch seller by ID |
| PATCH | `/update-seller-approval/:id` | access JWT -> admin | toggle seller approval |

Admin seller listings can expose password-bearing Mongoose documents because the service/controller does not consistently project or strip `password`.

The seller-detail route is public despite being under `/api/admin`; it has no access or role middleware.

## Upload design

There are two Multer implementations:

### `src/config/multer.config.js`

Used by header and category-adjacent upload code:

- memory storage;
- maximum 2 MB;
- allowed JPEG, PNG, WebP;
- exported `uploadImgMulter`.

### `src/middleware/files.middleware.js`

Used by product and banner modules:

- memory storage;
- intended 2 MB limit;
- checks file MIME starts with `image/`, not an exact JPEG/PNG/WebP allowlist;
- the config property is `limit`, while Multer normally uses `limits`, so the configured file-size limit may not apply as intended.

ImageKit utility functions:

- upload buffer to a folder;
- return `{ url, fileId }`;
- delete by `fileId`.

Folders:

- product: `/products`;
- header: `/header`;
- banner: `/banner`;

Always store `fileId` with uploaded media. It is required for reliable deletion.

## Active versus legacy code

### Active

`src/app.js` mounts:

- auth;
- header;
- banner;
- admin;
- products;
- categories;
- seller.

The active implementation is spread across `src/modules/` and shared `src/model/`, `src/middleware/`, `src/utils/`, and `src/config/`.

### Legacy/inactive

`src/routes/post.routes.js` is not mounted. It describes older routes for user, admin, seller, product, header, banner, category, and homepage behavior.

`src/controllers/` contains older implementations that are not used by the active module routers:

- legacy auth;
- legacy admin;
- legacy seller;
- legacy product;
- legacy homepage/header/banner.

Do not mount legacy routes until they are repaired. They contain duplicate, incomplete, and undeclared-symbol behavior.

## Response conventions

Common success:

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

Common failure:

```json
{
  "success": false,
  "message": "...",
  "error": "..."
}
```

There is no single standard response shape. Auth, banner, product, category, seller, admin, and legacy controllers use different field names (`data`, `seller`, `product`, `products`, `banner`, `banners`, `updatedProduct`, and so on).

Typical status choices:

- 200: successful reads, updates, and deletes that return a response body;
- 201: successful resource creation;
- 400: malformed request data or invalid operation input;
- 401: missing/invalid/expired JWT or invalid login credentials;
- 409: duplicate account details or another resource/state conflict, including the banner limit;
- 403: role or ownership denial;
- 404: missing entity;
- 500: unexpected database or service failure.

Use the status that describes the outcome rather than a generic 200/400/500. Keep validation failures distinct from authorization failures, missing resources, conflicts, and unexpected server errors. Preserve existing response bodies and route behavior when correcting a status code.

## Current implementation caveats

Treat these as facts that need deliberate fixes:

- `src/app.js` applies two separate CORS middleware calls. One fallback is `FRONTEND_URL || localhost`; the second uses `FRONTEND_URL` directly and also defines allowed headers/methods. Consolidate them.
- Access tokens are returned in JSON and accepted from the Bearer header, while `setAccesstoken()` and access-cookie clearing are inactive/commented. Do not document access-token cookie behavior as active.
- Refresh logout uses refresh JWT middleware instead of access JWT middleware.
- Refresh middleware verifies JWT/user existence but does not compare SHA-256 hash or `deviceId` against `Token.refreshTokenHash`.
- Auth registration/login/refresh controllers return `accessToken` in JSON.
- Password reset controller logs old-password comparison and verification state; remove password/security logging.
- `AUTH_MESSAGES.USER_NOT_EXIT` is now declared in auth constants.
- The signed-in `/reset-password` endpoint has no Zod password validation and compares old/new passwords with loose equality; the separate OTP reset endpoint validates its new password.
- The signed-in `/reset-password` controller logs password-comparison results and should not log authentication state. `setNewPassword()` no longer logs the generated password hash.
- Forgot-password's known-user send path is incomplete: `generateAndSendOtp()` returns `true` rather than the generated OTP, but its caller passes the return value to OTP persistence. See the OTP lifecycle section before changing this flow.
- The OTP reset completion uses a MongoDB transaction and therefore requires a replica set or sharded deployment.
- `getMe` references `printCatchError(error)` without importing or defining `printCatchError` in the active auth controller.
- `server.js` does not await MongoDB connection before listening.
- `src/app.js` mounts the legacy router only as commented-out code.
- Category middleware calls `.validate(...)` on a Zod schema.
- Product route declares its delete route twice.
- Product update-content controller uses `success: false` for a successful detail update.
- Product delete controller incorrectly reports `success: true` on some 500 errors.
- `fetchSellerActiveProducts` finds products but does not return them to the HTTP controller.
- Files middleware exact MIME allowlist and 2 MB limit are incomplete due to implementation details.
- User name uses misspelled `require` rather than `required`.
- Category uses misspelled `require` in the Mongoose field.
- Wishlist uses misspelled `require` and `{ timestamp: true }` instead of `{ timestamps: true }`.
- User and seller controllers can return password-bearing Mongoose documents.
- Active seller `getSellerById` and public lookup may be inconsistent about active/approved account requirements.
- Admin `get-seller/:id` route has no authentication or role middleware.
- Banner list code returns a Mongoose query rather than always awaiting it before some paths.
- Banner count middleware returns 409 when the configured banner limit is reached.
- Banner and many controllers log caught errors directly.
- Header logo replacement, now implemented in the service, must still be paired with correct Zod multipart parsing and cleanup behavior.
- Legacy `post.routes.js` and `src/controllers/` contain additional undeclared values, typos, incomplete wishlist/delete/forget-password logic, and incorrect response assumptions.
- Prisma/PostgreSQL dependencies and legacy validation code are not active application database implementations.
- There is no test suite or global error middleware.

## Safe modification guide

### For auth changes

- Modify `src/modules/auth/*`, not legacy `src/controllers/auth.controller.js`, unless the task explicitly targets legacy code.
- Keep `/api/auth/*` paths stable unless the API contract is intentionally changed.
- Preserve bcrypt cost 12 unless a security design is deliberately replacing it.
- Keep separate access and refresh secrets.
- Preserve `userid` and `role` JWT payload keys unless every middleware is migrated together.
- Keep `req.data` for Zod registration/login input and `req.user` password-free for protected requests.
- Preserve or intentionally redesign the `{ userId, deviceId }` unique session model.
- Never accept `role`, `isActive`, or `isApproved` from public registration input.
- Never log access tokens, refresh tokens, device IDs, old passwords, new passwords, or password hashes.
- Match cookie clearing options with cookie setting options.
- If changing the refresh flow, verify refresh JWT, device ID, and stored `Token.refreshTokenHash` together.

### For active feature changes

- Work in `src/modules/<feature>/`.
- Keep the route -> middleware -> controller -> service -> model flow.
- Validate request bodies before database writes.
- Reuse `validateAccessToken`, `requireAdmin`, `requireSeller`, and ownership middleware appropriately.
- For new ImageKit media, store both `url` and `fileId`.
- Clean up uploaded/old ImageKit files carefully when database operations fail or media is replaced.
- Add ObjectId validation before Mongoose lookups where a route accepts `:id`.
- Use `mongoose.isValidObjectId()` or a schema-level guard.
- Strip password fields from seller/admin responses.
- Add tests, even though none exist, for auth, authorization, ownership, and upload behavior.

### For Mongoose changes

- Verify existing field names used by routes and services before renaming.
- Fix misspelled `require` flags to `required: true` if adding constraints.
- Preserve unique `username`, `email`, `phoneNum`, and `{ userId, deviceId }` behavior.
- Use timestamps consistently.
- Plan migrations/backfills before changing enum values or schema field names.

## Recommended request testing checklist

1. Start MongoDB and verify `MONGODBURL`.
2. Confirm all required environment variables exist.
3. Confirm CORS origin matches `FRONTEND_URL`.
4. Send registration/login JSON and verify the returned access token.
5. Send protected requests as `Authorization: Bearer <accessToken>` and verify `deviceId` plus `RefreshToken` cookies.
6. Verify customer, seller, and admin account flags.
7. Verify admin registration uses an existing admin Bearer access token.
8. Verify refresh behavior with a stable device cookie.
9. Verify logout deletes only the current device session.
10. Test owner/admin checks for seller and product operations.
11. Test 2 MB and MIME limits using both file and JSON clients.
12. Verify no password or JWT secret appears in responses or logs.
13. Do not assume legacy `/api` routes are live until the legacy router is mounted and repaired.
