# Frontend Agent Guide

## Verified implementation status

This section reflects the source code currently in `frontend/`. It supersedes older notes below
where they conflict.

- Product detail, wishlist, cart, checkout, order history, and seller storefront routes are
  implemented and use backend APIs.
- Authentication uses an in-memory access token and an HTTP-only refresh cookie. Session
  restoration, logout cleanup, role gating, and Axios refresh behavior are centralized.
- Cart data is persisted per customer in browser localStorage. Product price and stock are
  synchronized from the public product endpoint when the cart restores. Browser-local prices
  remain presentation-only; the backend remains authoritative for checkout totals.
- Wishlist and cart state are customer-specific. The checkout uses product IDs, quantities,
  and the delivery address sent to backend endpoints.
- Seller management is limited to active products for the current seller because no private
  endpoint lists inactive/pending/rejected products. The frontend does not fabricate those
  states.
- Vitest is installed with the `npm run test` script. Run `npm run lint`, `npm run test`, and
  `npm run build` from `frontend/` for verification.

## Seller implementation log

The seller dashboard task must preserve real backend behavior and must not use fabricated
seller, sales, revenue, rating, or payout data.

### API status

- `GET /auth/me` — integrated through the auth context for the authenticated seller dashboard.
- `GET /products/:id/seller-active-products` — integrated for active catalog listings and
  public seller storefront products. The frontend uses the authenticated seller ID from
  `/auth/me`; the backend must still enforce public filtering and ownership.
- `POST /products/create-product` — integrated by `ProductCreateForm`.
- `PATCH /products/:id/update-product-content` — integrated by `ProductEditForm`.
- `PATCH /products/:id/update-product-image` — integrated by `ProductEditForm`.
- `DELETE /products/:id/delete-product` — integrated with confirmation and list refresh.
- `GET /categories` — integrated for product category selection and catalog filtering.
- `GET /seller/:id` — integrated for approved public storefront profile display.
- `GET /seller/any/:id` — not used publicly; it is private and owner/admin controlled.

### Backend limitations documented for future work

- No backend endpoint currently lists all products owned by the authenticated seller,
  including inactive/pending/rejected products. The seller management list therefore only
  uses `GET /products/:id/seller-active-products` and must not imply that it represents the
  complete private seller catalog.
- No backend seller profile/update endpoint is available. Store name, description, logo,
  banner, and public contact editing are not implemented.
- The backend exposes only boolean `isApproved`/`isActive` fields. A separate rejected status
  must not be invented without a backend field or status enum.

### Change log

- Replaced the seller dashboard demo profile and fabricated analytics with `/auth/me`,
  approval/active status, seller name, email, and active-product count.
- Added a centralized active-seller product method and centralized update/delete/image APIs.
- Replaced the seller product placeholder with search, category filtering, loading/error/empty
  states, active-product display, edit navigation, and confirmed deletion.
- Added the `/seller/products/[id]` edit workflow for content and image replacement.
- Extended the public `/seller/[id]` storefront to load approved seller data and active products.
- Fixed the backend seller-active response and active-only filtering as a supporting change.

This guide is the source of truth for the Next.js frontend in `frontend/`. Read it before
changing routes, authentication, API integration, or UI components.

## 1. Project overview

ShopSphere is the storefront and management frontend for the Ecommerce-clone project.

The implemented frontend currently provides:

- Public storefront header and navigation
- Published banner carousel
- Public product and category browsing
- In-memory product search and category filtering
- A high-contrast light/dark appearance with a sun/moon control and saved preference
- Shared login plus customer and seller registration screens
- Three-step OTP password recovery
- Admin seller approval, category management, banner management, and header settings
- Seller product creation
- Public approved-seller profile pages
- Customer COD and Stripe Checkout payment flows with customer/seller order management

The following areas are not implemented as working application features:

- Product detail route
- Wishlist
- Server-side route middleware
- A mounted authenticated password-change form

The seller dashboard route exists, but its statistics and profile are static demo content; the
seller product-listing route is only a placeholder heading.

### Checkout and orders

- The cart places orders through either the customer-only COD endpoint or the Stripe checkout
  endpoint using product IDs, quantities, and a validated delivery address. Stripe payments use
  the backend-created hosted checkout URL and return to `/order/success` or `/order/cancel`.
  Payment confirmation and fulfillment remain controlled by the backend Stripe webhook.
- `/customer/orders` lists all, completed, and cancelled customer orders; detail pages display
  the backend payment method/status and periodically refresh pending Stripe payments. Customer
  detail pages support hold-to-cancel only while an order is placed.
- `/me-seller/orders` lists seller orders with awaiting-confirmation, completed, cancelled, and
  returned filters. Seller actions advance placed → confirmed → processing; completed-delivery
  records are read-only through the available routes.
- Order requests use the shared authenticated Axios client. `RoleGate` improves the UI only;
  backend access-token, role, and ownership checks remain authoritative.

## 2. Technology and commands

The frontend uses:

- Next.js `16.5.1`
- React and React DOM `19.3.1`
- React App Router
- Axios `^1.22.0`
- Sass and CSS Modules `^1.108.2`
- `react-icons` `^5.7.0`
- ESLint `^10` with `eslint-config-next/core-web-vitals`
- React Compiler via `babel-plugin-react-compiler` and Next configuration

Run all commands from `frontend/`:

```bash
npm run dev
npm run build
npm run start
npm run lint
```

The normal development URL is `http://localhost:3000`.

The API URL is configured through `NEXT_PUBLIC_API_URL`. The value in `.env.local` is
currently `http://localhost:2222/api/`. The application fallback is
`https://ecommerce-clone-24oo.onrender.com/api/`.

```js
process.env.NEXT_PUBLIC_API_URL ||
  "https://ecommerce-clone-24oo.onrender.com/api/"
```

The API base is normalized to always end with `/`.

## 3. Complete frontend directory map

```text
frontend/
├── AGENTS.md
├── APIs.md
├── package.json
├── package-lock.json
├── .gitignore
├── jsconfig.json
├── next.config.mjs
├── eslint.config.mjs
├── .env.local
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
└── src/
    ├── app/
    │   ├── layout.js
    │   ├── globals.css
    │   ├── page.js
    │   ├── page.module.css
    │   ├── favicon.ico
    │   ├── (auth)/
    │   │   ├── login/page.js
    │   │   ├── forget-password/page.js
    │   │   ├── seller-register/page.js
    │   │   └── user-register/page.js
    │   ├── (dashboard)/
    │   │   ├── admin/page.js
    │   │   ├── admin/categories/page.js
    │   │   ├── admin/sellers/page.js
    │   │   ├── banners/page.js
    │   │   ├── banners/new/page.js
    │   │   ├── banners/[id]/page.js
    │   │   ├── header/page.js
    │   │   ├── seller/page.js
    │   │   ├── seller/products/page.js
    │   │   └── seller/products/new/page.js
    │   └── (shop)/
    │       ├── layout.jsx
    │       └── seller/[id]/page.jsx
    ├── components/
    │   ├── admin/
    │   │   ├── admin-home.jsx
    │   │   ├── category-manager.jsx
    │   │   ├── seller-manager.jsx
    │   │   ├── management.module.scss
    │   │   ├── banner/
    │   │   │   ├── banner-editor.jsx
    │   │   │   ├── banner-editor.module.scss
    │   │   │   ├── banner-maneger.jsx
    │   │   │   ├── banner-manager.module.scss
    │   │   │   └── banner.jsx
    │   │   └── header/header-manager.jsx
    │   ├── auth/
    │   │   ├── auth-left-design.module.jsx
    │   │   ├── forget-password-form.jsx
    │   │   ├── login-form.jsx
    │   │   └── register-form.jsx
    │   ├── header/
    │   │   ├── banner-display.jsx
    │   │   └── header-display.jsx
    │   ├── seller/
    │   │   ├── product-create-form.jsx
    │   │   ├── sellerDashboad.jsx
    │   │   ├── seller-public-profile.jsx
    │   │   └── seller-public-profile.module.scss
    │   ├── rolegate/
    │   │   └── role-gate.jsx
    │   ├── shop/
    │   │   ├── product-catalog.jsx
    │   │   └── product-catalog.module.scss
    │   └── styles/
    │       ├── auth-left-design.module.scss
    │       ├── banner-display.module.scss
    │       ├── header-manager.module.scss
    │       ├── header.module.scss
    │       ├── register-form.module.scss
    │       ├── user-register.module.scss
    │       └── seller/sellerProfile.module.scss
    ├── context/
    │   └── auth-context.jsx
    └── services/
        ├── api.service.js
        ├── auth.services.js
        ├── banner.services.js
        ├── catalog.services.js
        ├── header.services.js
        ├── seller.services.js
        └── token-manager.js
```

Do not treat `.next/` or `node_modules/` as source files. They are generated dependencies/build
output and must not be documented or edited as application code.

## 4. App Router architecture

`src/app` uses the Next.js App Router.

- `page.js` and `page.jsx` create routes.
- A folder in parentheses is a route group: it organizes files but adds no URL segment.
- Dynamic folders such as `[id]` map to URL parameters.
- Layout files are shared route shells.
- Route pages may be server components or client components. The current auth pages are client
  components because they use context, router navigation, state, and event handlers.

### Root layout

`src/app/layout.js` is the shared root layout.

It:

1. Imports `src/app/globals.css`.
2. Loads Geist and Geist Mono through `next/font/google`.
3. Adds font CSS variables to the `<html>` element.
4. Wraps every route in `AuthProvider`.
5. Sets generic create-next-app metadata for title and description.

The layout itself does not inspect cookies or perform server redirects.

### Route table

| URL | Source | Behavior |
|---|---|---|
| `/` | `src/app/page.js` | Header, banner carousel, product catalog |
| `/login` | `src/app/(auth)/login/page.js` | Login form |
| `/user-register` | `src/app/(auth)/user-register/page.js` | Customer registration |
| `/seller-register` | `src/app/(auth)/seller-register/page.js` | Seller registration |
| `/forget-password` | `src/app/(auth)/forget-password/page.js` | Three-step OTP password reset |
| `/admin` | `src/app/(dashboard)/admin/page.js` | Admin dashboard cards |
| `/admin/sellers` | `src/app/(dashboard)/admin/sellers/page.js` | Seller review and approval |
| `/admin/categories` | `src/app/(dashboard)/admin/categories/page.js` | Category create/delete |
| `/banners` | `src/app/(dashboard)/banners/page.js` | Banner list |
| `/banners/new` | `src/app/(dashboard)/banners/new/page.js` | Banner editor in create mode (`useParams().id` is undefined) |
| `/banners/[id]` | `src/app/(dashboard)/banners/[id]/page.js` | Banner content/image edit and delete |
| `/header` | `src/app/(dashboard)/header/page.js` | Header settings |
| `/seller` | `src/app/(dashboard)/seller/page.js` | Seller-gated demo dashboard/profile |
| `/seller/products` | `src/app/(dashboard)/seller/products/page.js` | Seller-gated placeholder heading |
| `/seller/products/new` | `src/app/(dashboard)/seller/products/new/page.js` | Seller product creation |
| `/seller/[id]` | `src/app/(shop)/seller/[id]/page.jsx` | Public approved-seller profile |

The `(auth)`, `(dashboard)`, and `(shop)` names do not appear in public URLs.

## 5. Authentication architecture

The auth flow is divided across context, route adapters, forms, services, and HTTP infrastructure:

```text
Auth route
  -> useAuth() or authAPIs
  -> LoginForm / RegisterForm / ForgetPasswordForm
  -> auth.services.js
  -> api.service.js Axios instance
  -> token-manager.js
  -> backend /api/auth endpoints
```

### Auth context

`src/context/auth-context.jsx` provides:

- `user`
- `authStatus`: `loading`, `authenticated`, or `unauthenticated`
- `isAuthenticated`
- `login(formData)`
- `logout()`
- `setSession(accessToken, userData)`
- `clearSession()`

`AuthProvider` is mounted by the root layout.

Session behavior:

1. On mount, it calls `/auth/gen-new-access-token` to restore a browser refresh-token session.
2. If the refresh response contains no user object, it calls `/auth/me`.
3. It stores only the access token in the in-memory `token-manager`.
4. It stores user data in React context state.
5. Browser refresh reconnects through the refresh cookie; the frontend does not persist auth in
   `localStorage` or `sessionStorage`.
6. Logout always clears the local session, even if the backend logout request throws.

The context listens for `auth:session-expired`, dispatched by the Axios response interceptor.

### In-memory access-token manager

`src/services/token-manager.js` keeps one module-level access token.

It is intentionally in memory. It:

- Avoids storing bearer tokens in browser storage
- Allows the Axios request interceptor to attach `Authorization: Bearer <token>`
- Loses the access token on full browser refresh, while the HttpOnly refresh cookie can restore it

The manager rejects empty or non-string tokens.

### Axios service and refresh flow

`src/services/api.service.js` creates one Axios instance with:

- Configured/normalized base URL
- `withCredentials: true`
- A request interceptor for access-token attachment
- A response interceptor for one-time 401 refresh/retry behavior

Public/auth endpoints excluded from the access-token attachment and/or refresh logic include:

- Login
- Customer, seller, and admin registration
- Logout
- Refresh-token endpoint

For an unauthorized protected request:

1. A 401 is recognized.
2. If the request has not already been retried, a refresh request is started.
3. Concurrent 401 failures share one module-level refresh promise.
4. The returned access token is saved in `tokenManager`.
5. The failed request receives the new Bearer token and is retried once.
6. If refresh fails, the token is cleared and `auth:session-expired` is dispatched.

The retry guard is `_retry`; it prevents an infinite retry loop.

### Auth service methods

`src/services/auth.services.js` exposes:

| Method | Request |
|---|---|
| `login(formData)` | `POST /auth/login` |
| `register(formData)` | `POST /auth/register` |
| `registerSeller(formData)` | `POST /auth/register/seller` |
| `registerAdmin(formData)` | `POST /auth/register/admin` |
| `logout()` | `POST /auth/logout` |
| `refreshToken()` | `POST /auth/gen-new-access-token` |
| `resetPassword(formData)` | `POST /auth/reset-password` |
| `user()` | `GET /auth/me` |
| `getUser()` | `GET /auth/me` |
| `sendOtp(email)` | `POST /auth/send-otp` |
| `verifyOtp({ resetRequestId, otp })` | `POST /auth/verify-otp` |
| `generateNewPassword({ resetRequestId, newPassword })` | `POST /auth/generate-new-password` |

All methods return `response.data` and let Axios errors propagate to callers.

## 6. Login flow

`src/app/(auth)/login/page.js` is a client route adapter.

It:

- Reads `login` from `useAuth()`
- Calls `login(formData)`
- Requires a returned user
- Navigates to `/` with `router.replace('/')`

`src/components/auth/login-form.jsx` owns login interaction state:

- `formData`: email and password
- `errors`
- `touched`
- `serverError`
- `showPassword`
- `isSubmitting`
- `isSuccess`

Validation:

- Email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
- Password must be non-empty.
- Native validation is disabled; React performs validation.
- Fields validate on blur.
- Touched fields revalidate on change.
- Submit marks every field touched.

Submit behavior:

1. Prevent native form submission.
2. Validate email and password.
3. Disable fields and submit button while pending.
4. Trim email before calling `onLogin`.
5. Show success or extract `error.response.data.error/message`.
6. Clear loading in `finally`.
7. Clear form state after callback success.

The login footer links to `/user-register`. The current login form does not render a link to
`/forget-password`; users can only reach password recovery through a separately linked/direct route.

## 7. Registration flow

Customer and seller pages share `src/components/auth/register-form.jsx`.

The route decides the role operation:

- Customer route calls `authAPIs.register(payload)`.
- Seller route calls `authAPIs.registerSeller(payload)`.
- Neither form submits a role field.

Registration state includes:

- `username`
- `name`
- `email`
- `phoneNum`
- `password`
- `confirmPassword`
- `terms`

Frontend validation currently requires:

| Field | Rule |
|---|---|
| Username | 3–30 characters after trimming |
| Name | 3–100 characters after trimming |
| Email | Basic email pattern |
| Password | 8+ characters, uppercase, lowercase, number, special character |
| Phone | Exactly 10 digits after trimming |
| Confirm password | Exact match |
| Terms | Must be checked |

Password rules are:

- At least 8 characters
- One uppercase letter
- One lowercase letter
- One number
- One special character matching `@$!%*?&`

The strength meter is derived from the count of passed rules. It has six possible labels
(`Very Weak` through `Very Strong`) and six colors for 0–5 passed rules.

Submit behavior:

1. Prevent native submission.
2. Mark every field touched.
3. Stop submission if any validation error exists.
4. Trim username, name, email, and phone.
5. Exclude `confirmPassword` and `terms` from the backend payload.
6. Call the route-provided `onRegister(payload)`.
7. Customer/seller routes verify a valid access token and user object, call
   `setSession(accessToken, user)`, and navigate home.
8. Clear form state after success.

Expected backend registration payload:

```js
{
  username: "string",
  name: "string",
  email: "string",
  password: "string",
  phoneNum: "1234567890"
}
```

## 8. Forgot-password flow

`src/app/(auth)/forget-password/page.js` renders
`src/components/auth/forget-password-form.jsx`.

It is a mounted three-step flow:

### Step 1: Send OTP

- Collects email.
- Calls `authAPIs.sendOtp(email)`.
- Expects `response.success` and `response.requestId`.
- Stores `resetRequestId` and moves to step 2.
- The backend returns a generic success message for registered and nonexistent email addresses;
  the form advances on either success response rather than displaying whether an account exists.

### Step 2: Verify OTP

- Collects exactly a six-digit numeric code.
- Calls `verifyOtp({ resetRequestId, otp })`.
- Moves to step 3 if successful.

### Step 3: Generate password

- Collects and compares new password and confirm password.
- Calls `generateNewPassword({ resetRequestId, newPassword })`.
- Clears OTP/reset state and alerts on success.

The component uses local loading/error state and inline API error extraction. It has a link back
to `/login`.

The client sends no OTP in the send request; it expects `success` and `requestId`, and the backend
does not return OTP data in its JSON response. The current backend `generateAndSendOtp()` helper
returns `true` after sending the email, while the controller uses that return value as the OTP to
hash and persist. Therefore, registered-account OTP verification cannot succeed with the current
backend implementation. Unknown accounts receive the same generic success message and a generated
request ID, but have no reset record, so verification cannot complete for that ID. The UI flow is
implemented, but end-to-end password recovery is currently blocked by the backend send implementation.

The separate `resetPassword(formData)` service method also exists, but no current mounted UI calls
it. It maps to `POST /auth/reset-password`.

## 9. Auth design principles

### Separation of concerns

Route pages adapt operations to callbacks. Form components manage interactions and validation.
Services define HTTP endpoints. Context owns shared session state. SCSS owns presentation.

Why:

- Form UI does not need endpoint knowledge.
- Customer and seller registration reuse the same form.
- Session behavior is available to all route components.
- API contract changes stay in one service layer.

### Container/presentation composition

The route pages are container-like:

- Customer route chooses `/auth/register`.
- Seller route chooses `/auth/register/seller`.
- Login route chooses `useAuth().login`.
- The shared form is presentation and interaction logic.

`AuthLeftDesign` is a static shared presentation component. It does not call APIs or own auth state.

Why:

- Role choice stays separate from form markup.
- Auth branding is consistent across routes.
- One form fix applies to both registration roles.

### Controlled components

All auth fields are driven by React state. Touched and errors maps are separate from values.

Why:

- Validation can wait until blur or submit.
- Touched fields can revalidate on change.
- Password confirmation can revalidate when password changes.
- Loading and success states can disable or reset every control deterministically.

### Progressive validation

Fields are quiet before first interaction. Blur marks a field touched. Submit touches all fields.
Touched fields revalidate on change.

Why:

- Users do not see errors before entering a field.
- Once a field is active, feedback becomes immediate.
- Confirmation and password strength errors remain understandable.

### Fail-safe submit state

Auth forms:

- Call `preventDefault()`
- Stop if validation fails
- Disable fields/button during requests
- Use `finally` to restore loading state
- Extract server error messages
- Prevent duplicate submissions

Why:

- Slow network responses cannot trigger accidental repeat submits.
- Loading always ends, even on throw/catch outcomes.
- Field errors and request errors remain visually separate.

### Feedback separation

The auth UI separately renders:

- Inline field errors
- Form-level server errors
- Success status
- Password-strength feedback
- Loading/spinner state

Why:

- Inline errors identify a specific control.
- Server errors explain request-level failures.
- Status regions communicate result without replacing form structure.

### Boundary validation with backend authority

Frontend validation provides immediate UX feedback. The backend remains authoritative through
validation middleware and schemas.

The frontend and backend registration rules should remain aligned. If they diverge, update the
frontend or backend intentionally and document the mismatch; never treat frontend validation as
security authorization.

### In-memory access tokens and refresh cookies

Access tokens stay in memory. Refresh tokens are browser cookies managed by the backend.

Why:

- Short-lived bearer tokens are attached only when needed.
- Full JavaScript access to bearer tokens is reduced.
- Refresh logic can restore the session without React persistence.

This design requires correct backend cookie attributes and frontend/backend CORS credentials.

### Role-gated UX

`RoleGate` waits for auth restoration, then compares `user.role` with the requested role.

It provides:

- Checking state
- Sign-in message for unauthenticated users
- Access-denied message for wrong roles
- Child rendering for the correct role

This improves navigation and UX but is not server security. Backend routes must independently
verify access tokens and roles.

### Accessible auth UI

The auth components use:

- Semantic `form`, `section`, `header`, and `footer` elements
- Visible and associated labels
- `aria-invalid`
- `aria-describedby`
- `role="alert"` for errors
- `role="status"` for success
- `aria-busy` on submit controls
- Password toggle `aria-label` and `aria-pressed`
- `role="progressbar"` for password strength
- Decorative icon `aria-hidden`
- `:focus-visible` keyboard focus

Why:

- Native semantics expose field purpose.
- Assistive technology can discover errors and status.
- Password visibility and strength are machine-readable.

### Auth visual system

The auth palette primarily uses:

- Indigo: `#6366f1`
- Indigo hover: `#4f46e5`
- Error: `#ef4444`
- Success: `#22c55e`
- Neutral text and border scales
- 6 px, 10 px, and 16 px corner radii
- 150 ms transitions

The left panel uses a dark indigo gradient, translucent feature cards, trust indicators, and
decorative floating shapes. The right panel is a focused form card.

## 10. Storefront architecture

The home route composes:

```text
HeaderDisplay
  -> GET /header

BannerDisplay
  -> GET /banner

ProductCatalog
  -> Promise.all(GET /products, GET /categories)
```

### HeaderDisplay

`src/components/header/header-display.jsx`:

- Fetches header configuration once on mount.
- Renders nothing if header data cannot be loaded.
- Displays an ImageKit/logo URL or shopping-bag fallback.
- Sorts visible navigation links by `order`.
- Renders mobile navigation from local `menuOpen` state.
- Shows authentication links while unauthenticated.
- Shows Sign out while authenticated.
- Calls `logout()` from auth context.
- Has a search input that is display-only; it does not filter `ProductCatalog`.

### BannerDisplay

`src/components/header/banner-display.jsx`:

- Fetches public published banners from `/banner`.
- Handles `result.banners` or `result.data` response shapes.
- Renders nothing for an empty array or error.
- Shows one banner at a time.
- Advances every five seconds if at least two banners exist.
- Stops auto-advance when `prefers-reduced-motion: reduce` is active.
- Supports previous/next controls and pagination dots.

### ProductCatalog

`src/components/shop/product-catalog.jsx`:

- Fetches products and categories in parallel.
- Uses a local selected-category value.
- Uses a local search value.
- Filters only loaded in-memory arrays.
- Searches `productName` and `description`, case-insensitively.
- Resolves category references as populated objects or IDs.
- Resolves seller references as strings or objects.
- Renders first-image thumbnails, category labels, price, stock, and description.
- Links to `/seller/[id]` when a seller ID exists.
- Shows loading skeletons, API errors, and empty states.

The catalog has no pagination, server-side filtering, sorting, cart, or product-detail route.

## 11. Seller architecture

### ProductCreateForm

`src/components/seller/product-create-form.jsx` is a seller-only form.

On mount:

- Loads categories through `categoryAPIs.getAll()`.
- Disables category selection while categories load or none exist.

On submit:

1. Builds a `FormData` from the native form.
2. Removes the native `images` field.
3. Re-adds selected files under repeated `images` keys.
4. Posts `productAPIs.create(formData)`.

Validation and limits:

- Product name: 3–150 characters
- Description: required, max 5000 characters
- Price: minimum `0.01`
- Stock: minimum `1`
- Category: required
- Images: required, maximum five files
- Maximum file size: 2 MB each
- Accepted UI types: JPEG, PNG, WebP

The form updates success/error state locally and resets on success.

### SellerDashboard

`src/components/seller/sellerDashboad.jsx` is rendered by `/seller` inside
`RoleGate role="seller"`. Its profile values, completion checklist, performance totals, and
approval badge are static sample content (including the displayed name Maya Johnson and
28 products). The component also requests the current user through `authAPIs.getUser()` and
stores the response in local state, but does not use that state to render the dashboard; it logs
the response and any request error to the console.

The dashboard links to `/seller/products` and `/seller/products/new`. The first route currently
renders only an `All Products` heading within a seller `RoleGate`; it is not a product list.
The second route renders the actual product creation form.

### Public seller profile

`src/components/seller/seller-public-profile.jsx` requests
`GET /seller/:id` and renders only the approved seller's public name and username.

It includes loading, unavailable, and success states and links back to `/`.

The profile route uses `Suspense` around dynamic params.

## 12. Admin architecture

All management routes use `RoleGate role="admin"` except the seller product route, which uses
`RoleGate role="seller"`.

### AdminHome

`src/components/admin/admin-home.jsx` is a link hub for:

- `/admin/sellers`
- `/admin/categories`
- `/banners`

### SellerManager

`src/components/admin/seller-manager.jsx`:

- Fetches all sellers.
- Loads seller details on demand.
- Toggles approval with `/admin/update-seller-approval/:id`.
- Sends an empty JSON object because approval is a backend toggle.
- Updates local approval status from `result.seller.isApproved`.
- Shows approved/pending badges and busy state.

### CategoryManager

`src/components/admin/category-manager.jsx`:

- Fetches categories.
- Creates `{ categoryType, description }`.
- Deletes through a confirmed browser dialog.
- Updates the local array after successful API operations.

### BannerManager

`src/components/admin/banner/banner-maneger.jsx`:

- Fetches all banners.
- Counts total/published/draft.
- Enforces a frontend five-banner limit.
- Disables creation when five banners are loaded.
- Links to create/edit routes.
- Uses refresh/retry UI for failed loads.

The source filename is intentionally spelled `banner-maneger.jsx`; do not rename without updating
all imports.

### BannerEditor

`src/components/admin/banner/banner-editor.jsx`:

- Handles create and edit mode.
- Loads existing values from `getAll()` and finds the current `_id`.
- PATCHes content/status separately.
- PATCHes image replacement separately with the multipart field name `banner`.
- Shows an object-URL preview for a newly selected image.
- Revokes preview object URLs when replaced/unmounted.
- Requires a banner image on creation.
- Allows image replacement on edit.
- Uses confirmation before delete.
- Navigates back to `/banners` after create/delete.

Accepted image types and limits match the backend: JPEG, PNG, WebP and at most 2 MB.

### HeaderManager

`src/components/admin/header/header-manager.jsx`:

- Loads current header data.
- Edits search placeholder and register label.
- Edits up to five navigation links.
- Edits visibility and order for navigation links.
- Edits three authentication link labels and paths.
- Uploads an optional `logo` file.
- Posts JSON strings for `navLinks` and `authLinks`.

The `HeaderManager` route is `/header` and should remain admin-gated.

## 13. Service and API reference

### Shared API client

`src/services/api.service.js`:

- Normalizes API URL with a trailing slash.
- Uses `withCredentials: true`.
- Automatically attaches access tokens.
- Shares refresh work across protected requests.
- Dispatches session expiration to the auth context.

Do not call `axios` directly for application endpoints unless there is a documented reason.
Reuse `api` or add a feature service method.

### Catalog service

`src/services/catalog.services.js`:

| Method | Endpoint |
|---|---|
| `categoryAPIs.getAll()` | `GET /categories` |
| `categoryAPIs.create(data)` | `POST /categories/create-category` |
| `categoryAPIs.delete(id)` | `DELETE /categories/delete-category/:id` |
| `productAPIs.getAll()` | `GET /products` |
| `productAPIs.create(formData)` | `POST /products/create-product` |

### Header service

`src/services/header.services.js`:

| Method | Endpoint |
|---|---|
| `headerAPIs.get()` | `GET /header` |
| `headerAPIs.update(formData)` | `POST /header` |

### Banner service

`src/services/banner.services.js`:

| Method | Endpoint |
|---|---|
| `bannerAPIs.getAll()` | `GET /banner/all-banners` |
| `bannerAPIs.get()` | `GET /banner` |
| `bannerAPIs.post(formData)` | `POST /banner/create-banner` |
| `bannerAPIs.patch(id, data)` | `PATCH /banner/update-banner-content/:id` |
| `bannerAPIs.patchImage(id, formData)` | `PATCH /banner/update-banner-image/:id` |
| `bannerAPIs.delete(id)` | `DELETE /banner/delete-banner/:id` |

### Seller service

`src/services/seller.services.js`:

| Method | Endpoint |
|---|---|
| `sellerAPIs.getAll()` | `GET /admin/get-all-sellers` |
| `sellerAPIs.getAnyById(id)` | `GET /seller/any/:id` |
| `sellerAPIs.getApprovedById(id)` | `GET /seller/:id` |
| `sellerAPIs.toggleApproval(id)` | `PATCH /admin/update-seller-approval/:id` |

## 14. Styling architecture

`src/app/globals.css` is intentionally small:

- Universal `box-sizing: border-box`
- Removes page padding and margin
- Makes links inherit color and remove underline

Component styling is mostly Sass CSS Modules.

| Style file | Responsibility |
|---|---|
| `components/styles/user-register.module.scss` | Split auth wrapper |
| `components/styles/register-form.module.scss` | Login/register/OTP card and controls |
| `components/styles/auth-left-design.module.scss` | Brand panel, features, trust, shapes |
| `components/styles/header.module.scss` | Storefront header and mobile menu |
| `components/styles/banner-display.module.scss` | Banner hero and carousel controls |
| `components/styles/header-manager.module.scss` | Header editor |
| `components/styles/seller/sellerProfile.module.scss` | Seller dashboard/profile demo |
| `components/admin/management.module.scss` | Admin/seller shared management UI |
| `components/admin/banner/banner-manager.module.scss` | Banner list |
| `components/admin/banner/banner-editor.module.scss` | Banner create/edit |
| `components/seller/seller-public-profile.module.scss` | Public seller profile |
| `components/shop/product-catalog.module.scss` | Product grid/filter |

CSS Modules give each component local class names. Import them as:

```js
import styles from "./component.module.scss";
styles.className
```

Use bracket notation for hyphenated or dynamic keys:

```js
styles["wrapper"]
```

Responsive baselines:

- Auth split layout begins around 1024 px.
- Name fields become a single column around 480 px.
- Storefront and management components have component-local responsive rules.

## 15. Configuration files

### `jsconfig.json`

Defines:

```json
"@/*": ["./src/*"]
```

Prefer `@/*` for cross-directory imports. Relative imports are also valid for nearby files.

### `next.config.mjs`

Current options:

- `experimental.agentFeedback: true`
- `cacheComponents: true`
- `partialPrefetching: true`
- `reactCompiler: true`

Do not assume these options are defaults; they are project-specific.

### `eslint.config.mjs`

Uses Next.js Core Web Vitals rules and ignores:

- `.next/**`
- `out/**`
- `build/**`
- `next-env.d.ts`

### `.env.local`

Contains the local API URL. Environment files should not be committed if they contain secrets.
The current local API URL is non-secret and points to port `2222`.

### `package.json`

Do not add dependencies unless the requested feature genuinely requires them. Current scripts are
`dev`, `build`, `start`, and `lint`.

## 16. Public assets

`public/` contains create-next-app SVG assets:

- `file.svg`
- `globe.svg`
- `next.svg`
- `vercel.svg`
- `window.svg`

No current application component is known to import these assets. They are placeholders and
should not be described as ShopSphere storefront assets.

## 17. Known current limitations and inconsistencies

The following points describe the current implementation, not intended future behavior:

- Login, registration, role gate, banner, seller, and management states are client-side.
- `RoleGate` is a UX guard and does not replace backend authorization.
- `/login` redirects to `/` after success.
- `/user-register` and `/seller-register` set the session and redirect to `/`.
- `/forget-password` has a three-step client flow, but the backend currently persists `true`
  instead of the generated OTP for registered accounts, preventing successful OTP verification.
  Nonexistent accounts receive a generic success response but cannot verify because no reset
  record is created.
- An admin registration API service method exists, but there is no admin registration route or
  mounted admin registration form.
- Terms and privacy links, if retained in the auth UI, point to routes that do not exist.
- Auth left-panel copy says account creation even on login/forgot-password routes.
- `AuthLeftDesign` is reused across auth variants and may be visually/verbally misleading.
- The storefront header search input is not connected to the catalog search.
- The homepage has no product detail or cart route.
- The product catalog is on `/`; there is no separate `/products` route.
- `/seller/products` is a placeholder and does not display products.
- The `/seller` dashboard uses static demo profile/statistics; its user fetch is not reflected in
  the rendered values.
- Header settings and banner/seller/category management remain API-authorized operations.
- Seller public profiles use `/seller/:id`; they show only name and username.
- Banner creation is visually limited to five but backend enforcement must also exist.
- `src/components/admin/banner/banner.jsx` is an empty, unused file; active banner flows use
  `banner-maneger.jsx` and `banner-editor.jsx`.
- Product creation accepts up to five image files and validates 2 MB per file in the UI.
- Root metadata remains generic Create Next App content.
- `page.module.css` is currently unused.
- `src/app/(shop)/layout.jsx` is an empty pass-through layout.
- `.env.local` uses localhost API access for local development.

## 18. Modification rules

1. Run commands from `frontend/`.
2. Keep endpoint logic in `src/services/`.
3. Keep route-level role/adapters in `src/app/`.
4. Keep reusable UI interactions in `src/components/`.
5. Keep shared auth state in `src/context/auth-context.jsx`.
6. Keep presentation in CSS Modules/Sass.
7. Add `"use client"` only to components that require browser state, effects, router, or events.
8. Reuse `api` instead of creating independent Axios instances.
9. Reuse `getError`-style response extraction consistently.
10. Preserve `withCredentials: true` unless backend integration contracts change.
11. Never store bearer access tokens in `localStorage` or `sessionStorage`.
12. Never log passwords, OTP values, cookies, or access tokens.
13. Route groups do not add URL segments.
14. Dynamic route params must be awaited in async server components, when Next.js requires it.
15. Backend authorization is mandatory even when `RoleGate` is used.
16. Use confirmation dialogs for destructive category/banner actions.
17. Preserve loading, error, success, and empty states for API-backed screens.
18. Update this guide when routes, auth behavior, endpoints, or design decisions change.

## 19. Verification checklist

Run:

```bash
npm run lint
npm run build
```

For auth changes, manually verify:

- `/login`
- `/user-register`
- `/seller-register`
- `/forget-password`
- Send OTP, verify OTP, generate password
- Refresh-page session restoration
- Logout and session-expiration cleanup
- Empty, invalid, mismatched, and valid submissions
- Password strength for 0–5 passing rules
- Loading and duplicate-submit prevention
- Success and server-error feedback
- Layout around 480 px and 1024 px
- Keyboard focus and ARIA state

For API changes, verify:

- `NEXT_PUBLIC_API_URL` with and without a trailing slash
- Local and deployed API base URLs
- Backend CORS credential settings
- Cookie `Secure`, `SameSite`, and `HttpOnly` behavior
- Axios 401 refresh and retry behavior
- Multipart fields such as `images`, `banner`, and `logo`
- Backend access/role middleware for every admin/seller route

For frontend flow changes, verify the production build rather than only the dev server.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
