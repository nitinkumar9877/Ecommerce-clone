# Backend Agent Guide

## 1. Purpose and Current Runtime State

This directory is a Node.js, Express 5, CommonJS backend for the Ecommerce Clone.

The active application is a **modular monolith** built around MongoDB/Mongoose. A legacy controller-and-route layer also exists under `src/controllers/` and `src/routes/`, but it is **not mounted** by the current `src/app.js`. The active Express app currently mounts only `src/modules/auth/auth.routes.js`.

Therefore:

- Implement or change authentication work in `src/modules/auth/` and shared auth middleware/utilities.
- Do not assume legacy endpoints in `src/routes/post.routes.js` are reachable.
- Do not enable `src/routes/post.routes.js` merely because it exists; mounting it would introduce a mix of active and legacy code and should be treated as an integration decision.
- MongoDB is the implemented database for the running application.
- ImageKit is the implemented image storage provider.
- Supabase/PostgreSQL and Prisma files exist, but they are not in the active startup or request path.

## 2. Runtime Entry Flow

```text
npm run dev
  -> nodemon server.js
  -> server.js loads src/config/environment.config.js
  -> environment variables are read and required values are checked
  -> src/app.js builds the Express application
  -> MongoDB connect function is called
  -> Express listens on configData.PORT

HTTP browser request
  -> CORS
  -> express.json()
  -> express.urlencoded({ extended: true })
  -> cookie-parser
  -> /api/auth/* modular auth router
  -> route validation/auth middleware
  -> auth controller
  -> auth service
  -> Mongoose models and shared utilities
  -> JSON response
```

### `server.js`

- Loads the environment module.
- Loads the Express app.
- Loads `connectDb`.
- Calls `connectDb()` without awaiting it.
- Calls `app.listen(configData.PORT)`.
- Does not have a global Promise or Express error-handler fallback.

This means startup may announce that the server is listening before MongoDB is connected. `connectDb()` itself catches its Mongoose connection error instead of throwing it.

### `src/app.js`

The active app configuration is:

1. Create an Express app.
2. Configure CORS with `credentials: true`.
3. Allow the origin from `FRONTEND_URL`, or use `http://localhost:3000`.
4. Parse JSON bodies.
5. Parse URL-encoded bodies.
6. Parse cookies.
7. Mount `authRouter` at `/api/auth`.
8. Keep `apiRoutes` imported but commented out of `app.use`.

The legacy mount is:

```js
// app.use("/api",apiRoutes);
```

This means all `/api/admin`, `/api/seller`, `/api/product`, `/api/category`, `/api/header`, `/api/banner`, and `/api/user/*` routes are currently unreachable.

## 3. Complete Folder Map

```text
backend/
├── agent.md                              # This repository guide
├── package.json                          # npm scripts and dependencies
├── package-lock.json                     # locked dependency versions
├── prisma.config.ts                      # Prisma CLI agent skill configuration only
├── server.js                            # process entry point
├── uploads/                             # present directory; not used by active multer memory storage
└── src/
    ├── app.js                           # Express middleware and active router mounting
    ├── config/
    │   ├── environment.config.js        # dotenv loading and required env validation
    │   ├── imagekit.config.js           # ImageKit SDK instance
    │   └── multer.config.js             # memory upload storage and image validation
    ├── controllers/
    │   ├── auth.controller.js           # legacy auth controller
    │   ├── admin.controller.js          # legacy admin operations
    │   ├── seller.controller.js         # legacy seller product operations
    │   ├── product.controller.js        # legacy public/product/wishlist operations
    │   ├── createHomepage.controller.js # legacy header/banner creation
    │   └── getHomePage.controller.js    # legacy header/banner reads
    ├── middleware/
    │   ├── auth.middleware.js           # Zod body validation and JWT cookie verification
    │   ├── role.middleware.js           # coarse admin-or-seller middleware
    │   └── multer.middleware.js         # empty placeholder module
    ├── model/
    │   ├── user.model.js                # User Mongoose model
    │   ├── token.model.js               # refresh-session/device Mongoose model
    │   ├── product.model.js             # Product Mongoose model
    │   ├── Category.model.js            # Category Mongoose model
    │   ├── banner.model.js              # Banner Mongoose model
    │   ├── header.model.js              # Header Mongoose model
    │   └── wishlist.model.js            # Wishlist Mongoose model
    ├── modules/
    │   └── auth/
    │       ├── auth.routes.js           # active auth HTTP route table
    │       ├── auth.controller.js       # HTTP orchestration and response shaping
    │       ├── auth.service.js          # account and session domain operations
    │       ├── auth.validation.js       # Zod request schemas
    │       └── auth.constants.js        # auth messages and role constants
    ├── mongodb/
    │   └── connect.mondoDb.js           # Mongoose MongoDB connection helper
    ├── routes/
    │   └── post.routes.js               # legacy route table, not mounted
    ├── supabseDb/
    │   └── connect.supabaseDb.js        # unused PostgreSQL/pg pool wrapper
    ├── utils/
    │   ├── cookies.utils.js             # JWT creation and cookie setters
    │   ├── password.utils.js            # bcrypt hashing/comparison
    │   └── errors.utils.js              # console-only error logging
    └── validations/
        └── user.validation.js            # legacy duplicate auth Zod schemas
```

## 4. Active API

All active routes are prefixed with `/api/auth`.

| Method | Path | Middleware | Behavior |
|---|---|---|---|
| POST | `/api/auth/register` | register Zod validation | Creates a `customer` account, creates a device session, sets access and refresh cookies |
| POST | `/api/auth/register/seller` | register Zod validation | Creates a seller account with `isApproved: false`, creates a device session, sets cookies |
| POST | `/api/auth/register/Admin` | register Zod validation | Creates an `admin` account with `isApproved: true`; path casing is exact and unusual |
| POST | `/api/auth/login` | login Zod validation | Verifies email/password and creates or replaces a device session |
| POST | `/api/auth/logout` | access JWT middleware | Deletes the user's current `x-device-id` session and clears cookies |
| POST | `/api/auth/gen-new-access-token` | refresh JWT middleware | Verifies refresh cookie, loads user, creates a new access/refresh pair and replaces the device session |
| POST | `/api/auth/reset-password` | access JWT middleware | Compares old password and replaces it with a bcrypt hash |

Not mounted:

- `/api/auth/forget-password`
- `/api/user/me`
- Legacy admin/seller/product/header/banner routes

The route named `/api/auth/register/Admin` has a capital `A`. Integration code must use that exact spelling unless the route is intentionally normalized later.

## 5. Auth Module Design

### Design Principle

The auth module uses a **layered, separation-of-concerns design** inside a modular monolith:

```text
HTTP route
  -> validation/presentation middleware
  -> controller
  -> service
  -> model/utility
```

Responsibilities are intentionally separated:

- `auth.routes.js`: defines routes and composes middleware.
- `auth.validation.js`: defines Zod contracts.
- `auth.middleware.js`: parses/validates request data and verifies cookie JWTs.
- `auth.controller.js`: translates service outcomes into HTTP status and JSON.
- `auth.service.js`: owns account lookup, duplicate checks, password verification, session creation, logout, and password replacement.
- Mongoose and utility modules: persist users/sessions and implement cryptographic primitives.

This is the **controller-service-repository-adjacent** pattern: it is not strict Clean/Hexagonal Architecture because controllers and services import concrete Mongoose models and utility modules directly. It does achieve useful separation at the module boundary.

Supporting design principles visible in the implementation:

- **Single responsibility:** validation, HTTP handling, auth operations, password hashing, and JWT/cookie behavior have separate files.
- **Defense in depth:** Zod validates input before the service, JWT middleware verifies identity, and sensitive role logic is expected to be checked again near the protected operation.
- **Stateless access-token authentication plus server-side refresh-session tracking:** access JWTs carry identity, while refresh sessions are stored in MongoDB by user and device.
- **Fail-fast configuration:** required environment values are checked before exporting application configuration.
- **Password encapsulation:** no plaintext password should be accessed outside auth registration/login/reset services.
- **Device-scoped sessions:** each `x-device-id` represents one session record for a user.

Do not call this fully stateless authentication. Access JWT verification is stateless, but refresh-session management uses `TokenModel`.

### Registration Flow

1. `auth.routes.js` attaches `validateRegisterMiddleware(registerValidationsSchema)`.
2. The middleware first requires all registration fields.
3. Zod trims name, username, and email; validates the email format; validates username/name lengths; requires exactly 10 numeric phone digits; and requires a strong password.
4. Validated data is placed in `req.data`.
5. The controller chooses role and approval state:
   - Customer: `role = "customer"`, `isApproved = true`
   - Seller: `role = "seller"`, `isApproved = false`
   - Admin: `role = "admin"`, `isApproved = true`
6. `registerAccount` checks existing email and phone with separate MongoDB queries.
7. The password is bcrypt-hashed with `bcrypt.genSalt(12)`.
8. A User document is created.
9. The returned Mongoose object is converted to a plain object with `password` removed.
10. `createSession` requires `x-device-id`, creates access and refresh JWTs, creates/replaces a `Token` document, sets both HttpOnly cookies, and returns success.

Seller registration and admin registration create a session immediately. There is no approval gate in the session or product implementation.

### Login Flow

1. Login Zod validation requires an email and a non-empty password.
2. `loginAccount` finds the user by email.
3. The password is compared using bcrypt.
4. The password field is removed before passing the user into session creation.
5. `createSession` requires `x-device-id`.
6. A unique `(userId, deviceId)` session is created or updated.
7. Access and refresh cookies are set.

Email uniqueness and password checks are application-level/Mongoose checks; the route does not expose password or token values in JSON.

### Access-Token Flow

`validateAccessToken`:

1. Reads `AccessToken` from the cookie parser.
2. Requires `x-device-id`.
3. Verifies the JWT with `JWT_ACCESS_SECRET`.
4. Reads `userid` from the payload.
5. Loads the Mongoose user using `.select("-password")`.
6. Stores the user on `req.user`.
7. Calls `next()`.

JWT-specific failures return 401. Missing `x-device-id` currently falls into the middleware's general 500 response instead of a 400/401 response. Access-token middleware logs the raw token to console; this is unsafe and should not be repeated.

### Refresh-Token Flow

`validateRefreshToken`:

1. Reads `RefreshToken` from the cookie.
2. Verifies it with `JWT_REFRESH_SECRET`.
3. Reads `userid`.
4. Loads the user without the password.
5. Stores the user on `req.user`.

The refresh route then calls `createSession`, which:

1. Reads `x-device-id`.
2. Generates new access and refresh JWTs.
3. Stores/replaces the refresh-token session for `(userId, deviceId)`.
4. Sets both cookies.

The middleware does not currently verify that the refresh token exactly matches the stored `TokenModel.refreshToken`, and it does not validate the device session in the refresh route. This is a gap that should be addressed before production use.

### Logout Flow

1. Access middleware loads `req.user`.
2. The service reads `x-device-id`.
3. It finds `(userId, deviceId)`.
4. If found, it deletes the Token document and clears both cookies.
5. If missing, it throws `User has no login in this device`.

The access cookie can still be cryptographically valid until expiry if only a logout database operation fails or is bypassed.

### Reset-Password Flow

1. Access middleware authenticates the user.
2. The controller reads `oldPassword` and `newPassword` from the JSON body.
3. It looks up the user by `_id` and compares bcrypt hashes.
4. It rejects an old password that does not match.
5. It rejects use of the same old/new password.
6. It bcrypt-hashes the replacement and updates the user.

The route does not apply a Zod/password-strength schema to `newPassword`; only the controller identity check and service bcrypt hashing apply.

## 6. JWT, Cookie, and Session Details

JWT generation is implemented in `src/utils/cookies.utils.js`:

- Access payload: `{ userid, role }`
- Access secret: `JWT_ACCESS_SECRET`
- Access lifetime: 15 minutes
- Refresh payload: `{ userid, role }`
- Refresh secret: `JWT_REFRESH_SECRET`
- Refresh lifetime: 7 days

Cookies:

| Cookie | HttpOnly | Secure | SameSite | Max age |
|---|---|---|---|---|
| `AccessToken` | true | true only in production | lax | 15 minutes |
| `RefreshToken` | true | true in production | lax | 7 days |

Browser clients must use credentialed cross-origin requests. The CORS setup has `credentials: true`, and the frontend must also send credentials.

No bearer `Authorization` header is implemented. Authentication is cookie-only in the active auth module.

The `TokenModel` stores:

- `userId`
- `deviceId`
- `refreshToken`
- `expiresAt`
- `userAgent`
- `ipAddress`
- Mongoose timestamps

The `(userId, deviceId)` compound index is unique. `expiresAt` has a MongoDB TTL index, so expired records are removed asynchronously.

The refresh token is currently stored in plaintext in MongoDB with a comment recommending that it be hashed. Treat the database as security-sensitive.

## 7. Validation Contracts

### Active Auth Validation

`src/modules/auth/auth.validation.js` exports:

- `registerValidationsSchema`
- `loginValidationsSchema`

Registration rules:

- `name`: string, trimmed, 3–100 characters
- `username`: string, trimmed, 3–30 characters
- `email`: valid email, trimmed
- `password`: at least 8 characters and must contain lowercase, uppercase, digit, and one of `@$!%*?&`
- `phoneNum`: exactly 10 digits

Login rules:

- `email`: valid email
- `password`: non-empty string

Zod failures are returned by middleware as HTTP 400 with `success: false`, `errors`, and field names. Middleware also performs explicit required-field checks before Zod parsing.

### Legacy Duplicate Validation

`src/validations/user.validation.js` contains a second copy of auth Zod schemas. It validates login password complexity, unlike the active login schema. It is not on the active request path and should not be assumed to be in effect.

## 8. Mongoose Data Model

### User

Fields:

- `name`
- `username`
- `email`
- `password`
- `role`: `customer`, `seller`, or `admin`
- `phoneNum`
- `isActive`
- `isApproved`
- timestamps

Behavior:

- Username, email, and phone are unique.
- Email is lowercased.
- Registration sets `isActive: true`.
- Customer and admin accounts are registered as approved; seller accounts are not.
- The model includes a default `isApproved: false`.
- The `name.require` spelling is a typo; Mongoose's correct option is `required`. Actual name requirement is enforced by the active Zod middleware rather than guaranteed by the model.

Passwords stored in this collection must be bcrypt hashes, not plaintext.

### Token

One session record per `(userId, deviceId)`. A second login from the same device replaces the refresh token and metadata for that record. A second device creates a separate record.

### Product

Fields:

- `productName`
- `description`
- `price`
- `stock`
- `category` -> Category
- `seller` -> User
- `images[]` -> `{ url, fileId }`
- `isActive`
- timestamps

Constraints:

- Product name 3–150 characters.
- Description 1–5000 characters.
- Price is non-negative.
- Stock is a non-negative integer.
- Category and seller are required ObjectIds.
- Exactly 1–5 product images are required.

### Category

- `categoryType`, unique and trimmed
- `description`, default empty string
- `isApprove`, default true
- timestamps

### Banner

- `title`
- `description`
- `image.url`
- `image.fileId`
- `buttonText`, default `"Shop Now"`
- `buttonLink`, default `"/products"`
- `status`: `draft` or `published`
- timestamps

### Header

- `logo.url`
- `logo.fileId`
- `navLinks`
- `authLinks`
- no timestamps

The legacy header controller treats the header as a singleton and updates the first existing header.

### Wishlist

- `product` -> Product
- `user` -> User
- Mongoose option is `{ timestamp: true }`, not `{ timestamps: true }`, so automatic Mongoose timestamps are not enabled as written.

Wishlist functionality is commented out and no wishlist route is mounted.

## 9. Configuration

### Environment Loading

`src/config/environment.config.js` calls `dotenv.config()` and validates:

- `PORT`
- `NODE_ENV`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_SECRET`
- `MONGODBURL`
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_URL_ENDPOINT_URL`

It exports normalized values as `configData`.

`FRONTEND_URL` is read directly in `src/app.js` and is not required; it defaults to `http://localhost:3000`.

The config module does not include `FRONTEND_URL` in `configData`.

### Required Runtime Shape

Use `.env` values in the local backend directory, but never commit secrets:

```env
PORT=2222
NODE_ENV=development
JWT_ACCESS_SECRET=<strong-random-secret>
JWT_REFRESH_SECRET=<different-strong-random-secret>
MONGODBURL=<mongodb-connection-string>
IMAGEKIT_PUBLIC_KEY=<public-key>
IMAGEKIT_PRIVATE_KEY=<private-key>
IMAGEKIT_URL_ENDPOINT_URL=<url-endpoint>
FRONTEND_URL=http://localhost:3000
```

Use separate, high-entropy access and refresh secrets in production.

### MongoDB

`src/mongodb/connect.mondoDb.js` uses `mongoose.connect(configData.MONGO_URI)`. The filename has an intentional historical misspelling: `mondoDb.js`.

### PostgreSQL/Supabase

`src/supabseDb/connect.supabaseDb.js` also has an intentional historical misspelling: `supabseDb.js`.

It creates a `pg.Pool` with:

- `DATABASE_SUPABSE_URL`
- SSL `rejectUnauthorized: false`

It is not imported by `server.js`, `app.js`, or the auth module. There is no active Supabase/PostgreSQL application flow.

### Prisma

`prisma.config.ts` enables Prisma agent skill syncing for Claude, Cursor, agents, and Devin.

There is no Prisma schema in the backend tree and no active Prisma client usage in application code.

## 10. Image and Upload Architecture

The actual upload configuration is `src/config/multer.config.js`.

- Storage: memory
- Maximum file size: 2 MB
- Allowed MIME types: JPEG, PNG, WebP
- Files remain in `req.file` or `req.files` as buffers
- Nothing is written to `backend/uploads/`

ImageKit is initialized in `src/config/imagekit.config.js` from environment variables.

Legacy product/header/banner controllers use:

- Product folder: `/products`
- Header folder: `/header`
- Banner folder: `/banners`
- Response fields stored in MongoDB: `url` and `fileId`

The legacy delete controller is incomplete and references undeclared `Product` and `imagekitConfig` symbols.

## 11. Legacy Route and Controller Layer

`src/routes/post.routes.js` defines routes for:

- `/user/me`
- admin seller/category approval
- admin seller/customer/category listing and creation
- seller product creation
- public seller/category/product reads
- seller product update
- admin header/banner creation
- public header/banner reads

The router is currently not mounted by `src/app.js`, so these handlers are not part of the running API. It should be treated as dormant/in-progress code.

The legacy route file also has a structural bug: `module.exports = apiRoutes` appears before the remaining route registrations in the file. Even though JavaScript executes later statements on the exported Router object, code organization and the export position are misleading. The legacy route table should be repaired before it is remounted.

### Legacy Middleware and Authorization

`checkRole` accepts only roles `admin` or `seller`. It is coarse middleware.

Exact authorization must still be implemented in the controller:

- Admin operations check `req.user.role === "admin"`.
- Seller operations check `req.user.role === "seller"`.
- Product update additionally compares `product.seller` with `seller._id`.

This is defense in depth, but the legacy public mount remains disabled.

### Legacy Gaps

Be careful of these known implementation problems:

- The public `/api/auth/register/Admin` route creates an admin account; no shared secret or admin bootstrap protection exists.
- Seller registration creates a session despite the seller not being approved.
- Product/seller approval checks do not protect seller product creation in the active app because legacy routes are unmounted.
- There is no active `getMe`, forget-password, wishlist, or public product route.
- Legacy `src/controllers/auth.controller.js` contains an incomplete forget-password implementation and references an undefined `user` variable.
- Legacy route `/auth/forget-password` is commented out.
- Legacy product deletion route is commented out.
- Legacy product delete uses undeclared `Product` and `imagekitConfig` identifiers.
- Legacy product/public controllers contain misspelled `products.lenth === 0`; JavaScript returns `undefined`, so the intended empty-result branch does not execute.
- Legacy `getProduct` checks array-like `.lenth` after `findById`, which can never detect a missing document correctly.
- Legacy public product queries do not filter `isActive`.
- Legacy category/seller listing checks may be ineffective because `find()` returns arrays, even when empty.
- Legacy category approval dereferences `category.isApprove` without a missing-category null check.
- Legacy product update rejects `0` for price or stock because it uses truthiness for required fields.
- Legacy seller approval has an incorrect `findByIdAndUpdate` call in one branch that passes a user document instead of the ObjectId.
- Legacy wishlist schema and controller logic are incomplete.
- Legacy banner lookup checks `if (!banner)` even though Mongoose `find()` returns an array.
- Legacy header lookup sorts on `createdAt`, but the Header model has no timestamps.
- Legacy response shapes and statuses are inconsistent.
- Legacy errors are commonly logged locally instead of centralized through Express middleware.
- Legacy tests are absent.

## 12. Package and Test State

`package.json` is CommonJS:

```json
"type": "commonjs"
```

Scripts:

- `npm run dev`: `nodemon server.js`
- `npm test`: deliberately exits with `Error: no test specified`

Relevant dependencies include Express, Mongoose, bcrypt, JSON Web Token, cookie-parser, CORS, Zod, Multer, ImageKit, Prisma packages, and `pg`.

No backend test framework or test suite is currently configured.

## 13. Response Conventions

Auth controllers return JSON objects like:

```json
{
  "success": true,
  "message": "Login successful"
}
```

Validation failures use:

```json
{
  "success": false,
  "messsage": "This is not a valid data",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

There is a typo: registration middleware returns `messsage`; login middleware returns `message`.

Controller success/error field names are not globally standardized. New work should choose a consistent shape and update frontend integration and this guide, rather than assuming every endpoint follows one contract.

## 14. Frontend Integration Requirements

When calling active auth routes:

- Send JSON fields exactly as expected:
  - Registration: `name`, `username`, `email`, `password`, `phoneNum`
  - Login: `email`, `password`
  - Reset: `oldPassword`, `newPassword`
- Send `x-device-id` on register, seller register, admin register, login, logout, refresh, and any new authenticated request that uses session middleware.
- Send cross-origin browser requests with credentials enabled.
- Do not read access or refresh tokens from JSON; the server sets HttpOnly cookies.
- Account for the exact `/register/Admin` capitalized path.
- Handle 400 validation failures and 401/403/500 service failures.

Do not send or log passwords or JWT secrets.

## 15. Security and Production Concerns

Before production:

1. Remove public admin registration or require server-issued bootstrap/admin credentials.
2. Use separate high-entropy JWT secrets and a secret manager.
3. Require and validate `x-device-id` consistently, returning a 400/401 rather than 500.
4. Verify refresh tokens against `TokenModel.refreshToken` and the exact device.
5. Hash stored refresh tokens rather than storing plaintext.
6. Remove raw JWT logging and password/debug logging.
7. Apply reset-password Zod validation and enforce the same strength policy.
8. Restrict CORS to explicit trusted frontend origins.
9. Use HTTPS and appropriately secure cookie settings.
10. Add centralized error handling.
11. Await MongoDB connection before opening the HTTP listener.
12. Stop accepting requests if database connection fails.
13. Add rate limiting for registration/login/refresh/reset/password attempts.
14. Add account lockout or progressive delay as needed.
15. Re-evaluate whether seller approval blocks login, selling, or product creation.
16. Mount and repair legacy routes only after focused testing and authorization review.
17. Standardize HTTP status codes and response shapes.
18. Add automated tests for auth, authorization, session replacement, logout, and token expiry.

## 16. Change Guidelines for AI/Copilot

When modifying this backend:

- Preserve CommonJS syntax and `"type": "commonjs"`.
- Inspect `src/app.js` before assuming a route is active.
- Update `src/app.js` only when intentionally mounting a new route.
- Update the route table in this guide for any route or request contract change.
- Follow the existing auth module pattern: route -> validation/auth middleware -> controller -> service -> model/util.
- Keep account rules in the auth service and HTTP/status rules in the controller.
- Never return password hashes or refresh/access JWT strings in JSON.
- Use `req.user` only after access/refresh middleware has attached it.
- Require exact role checks in each protected domain operation; `checkRole` alone is not sufficient.
- Require ownership checks for seller-owned resources.
- Use `null`/existence checks before dereferencing Mongoose documents.
- Use `length` correctly and never `.lenth`.
- Validate numeric zero values explicitly instead of truthiness checks.
- Keep multipart field names synchronized with frontend and Multer:
  - product: `images`
  - header: `logo`
  - banner: `image`
- Keep ImageKit `url` and `fileId` together; if a record update/deletion removes an image, clean up the external ImageKit file as part of a reviewed transaction strategy.
- Do not expose or hard-code environment secrets.
- Do not treat legacy code as active merely because it is exported.
- If adding a feature already represented as a Mongoose model, first decide whether it belongs in a route and controller, and then implement it end to end.
- This backend has no configured test suite. Run the smallest relevant verification available, and add focused tests if test tooling is introduced.
