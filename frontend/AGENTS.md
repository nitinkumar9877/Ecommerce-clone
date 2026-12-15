# Frontend Agent Guide

This guide describes the current frontend in `frontend/`. It is the source of truth for structure, behavior, conventions, integrations, design decisions, and unfinished areas.

## Project summary

This is the Next.js 16 App Router frontend for ShopSphere. It contains customer/seller authentication, a public storefront with a banner carousel, product catalog, and approved-seller profiles, admin seller/category/banner management, and a seller product-creation flow. Product detail, cart, checkout, wishlist, and a global authentication provider are not implemented.

## Tech stack

From `package.json`:

- Next.js `16.5.1`
- React and React DOM `19.3.1`
- Axios `^1.22.0`
- Sass `^1.108.2`
- `react-icons` `^5.7.0`
- ESLint `^10`
- `eslint-config-next` `16.5.1`
- `babel-plugin-react-compiler` `1.0.0`

Scripts:

- `npm run dev` starts Next.js development mode.
- `npm run build` creates a production build.
- `npm run start` serves the production build.
- `npm run lint` runs ESLint.

The default frontend URL is `http://localhost:3000`. The fallback API base is `https://ecommerce-clone-24oo.onrender.com/api/`; set `NEXT_PUBLIC_API_URL` to override it.

## Directory map

```text
frontend/
├── AGENTS.md
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs
├── package.json
├── package-lock.json
├── .gitignore
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
└── src/
    ├── app/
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
    │   │   └── seller/products/new/page.js
    │   ├── (shop)/
    │   │   ├── layout.jsx
    │   │   └── seller/[id]/page.jsx
    │   ├── favicon.ico
    │   ├── globals.css
    │   ├── layout.js
    │   ├── page.js
    │   └── page.module.css
    ├── components/
    │   ├── admin/
    │   │   ├── admin-home.jsx
    │   │   ├── category-manager.jsx
    │   │   ├── role-gate.jsx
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
    │   │   ├── login-form.jsx
    │   │   └── register-form.jsx
    │   ├── header/
    │   │   ├── banner-display.jsx
    │   │   └── header-display.jsx
    │   ├── seller/
    │   │   ├── product-create-form.jsx
    │   │   ├── seller-public-profile.jsx
    │   │   └── seller-public-profile.module.scss
    │   ├── shop/
    │   │   ├── product-catalog.jsx
    │   │   └── product-catalog.module.scss
    │   └── styles/
    │       ├── auth-left-design.module.scss
    │       ├── banner-display.module.scss
    │       ├── header-manager.module.scss
    │       ├── header.module.scss
    │       ├── register-form.module.scss
    │       └── user-register.module.scss
    └── services/
        ├── api.service.js
        ├── auth.services.js
        ├── banner.services.js
        ├── catalog.services.js
        ├── header.services.js
        └── seller.services.js
```

`frontend/README.md` is not present in the current checkout. Do not count `.next/` or `node_modules/` as source; they are generated and ignored.

## App Router architecture

Routes are resolved from `src/app`. Files named `page.js` create routes.

### Root layout

`src/app/layout.js` is the shared layout:

- Imports `globals.css`.
- Loads Geist and Geist Mono with `next/font/google`.
- Adds font CSS variables to `<html>`.
- Sets page metadata to the create-next-app title and description (still generic).
- Renders all route content inside `<body>`.

This is a server layout and does not manage auth state or redirects. There is no root-level header or dashboard shell.

### Home route

`src/app/page.js` serves `/` and composes `HeaderDisplay`, `BannerDisplay`, then `ProductCatalog`. The client components fetch their own data. Product and category reads are public. The `(shop)/layout.jsx` file currently has no layout implementation and does not add visible UI.

### Route groups

Parentheses denote route groups. They organize files without adding URL segments.

| Public route | Source | Status |
|---|---|---|
| `/` | `src/app/page.js` | Store header, published banner carousel, and searchable/filterable product catalog |
| `/login` | `src/app/(auth)/login/page.js` | Login form and API call |
| `/user-register` | `src/app/(auth)/user-register/page.js` | Shared registration form wired to customer registration |
| `/seller-register` | `src/app/(auth)/seller-register/page.js` | Shared registration form wired to seller registration |
| `/forget-password` | `src/app/(auth)/forget-password/page.js` | Incomplete placeholder; it still displays login UI |
| `/admin` | `src/app/(dashboard)/admin/page.js` | Admin dashboard links, guarded in the client |
| `/admin/sellers` | `src/app/(dashboard)/admin/sellers/page.js` | Admin-only seller list, details, approval toggle |
| `/admin/categories` | `src/app/(dashboard)/admin/categories/page.js` | Admin category create/delete and public category list |
| `/banners` | `src/app/(dashboard)/banners/page.js` | Banner management list; API enforces admin access |
| `/banners/new` | `src/app/(dashboard)/banners/new/page.js` | Banner creation; route attempts session refresh |
| `/banners/[id]` | `src/app/(dashboard)/banners/[id]/page.js` | Banner content/image update or delete |
| `/header` | `src/app/(dashboard)/header/page.js` | Header settings form; no frontend role gate |
| `/seller/products/new` | `src/app/(dashboard)/seller/products/new/page.js` | Seller product creation form |
| `/seller/[id]` | `src/app/(shop)/seller/[id]/page.jsx` | Public profile for approved, active sellers |

Parenthesized route groups do not add URL segments. Admin/seller routes use `RoleGate`; banner pages only attempt token refresh and rely on protected backend APIs for authorization. The header manager route is not guarded in the frontend.

## Auth architecture

The auth flow is layered:

```text
Auth route page
  -> passes an operation callback
  -> LoginForm or RegisterForm
  -> auth.services.js
  -> api.service.js shared Axios instance
  -> backend /auth endpoint
```

### Route pages

Auth route pages use `"use client"` and act as adapters:

- Login calls `authAPIs.login(formData)`.
- Customer registration calls `authAPIs.register(formData)`.
- Seller registration calls `authAPIs.registerSeller(formData)`.
- The pages also compose `AuthLeftDesign` and the appropriate form.

There is currently no auth context, Redux store, global token state, cookie parser, or centralized redirect manager. `RoleGate` is a client-side role check for selected pages, not server-side route protection.

### Login flow

`src/components/auth/login-form.jsx`:

1. Initializes `email` and `password`.
2. Uses controlled inputs and local React state.
3. Validates email with a basic `name@domain.tld` regex.
4. Requires a non-empty password for login.
5. Validates again on blur and, after touch, on change.
6. Prevents native submit and stops requests if field errors exist.
7. Trims the email and calls `onLogin({ email, password })`.
8. Disables fields and the submit button while the callback is pending.
9. Shows success or extracts an API error.
10. Clears the form after success but does not navigate or update global auth state.

Password visibility is local state, toggled by an accessible icon button.

The login footer links to `/register`, but that route does not exist; the actual customer registration route is `/user-register`.

### Registration flow

`src/components/auth/register-form.jsx` is shared by customer and seller pages.

Fields:

- `username`
- `name`
- `email`
- `phoneNum`
- `password`
- `confirmPassword`
- `terms`

On submit:

1. Native submission is prevented.
2. Every field is marked touched and validated.
3. Submission stops if any field has an error.
4. `confirmPassword` and `terms` are excluded from the API payload.
5. `onRegister(payload)` receives trimmed `username`, `name`, `email`, `phoneNum`, and the password.
6. The form disables itself while the request is pending.
7. Success and server-error feedback are displayed.
8. Form state clears after success.

The success UI says “Redirecting to login...”, but no redirect is implemented.

### Validation rules

Frontend registration rules:

| Field | Frontend behavior |
|---|---|
| Username | Trimmed length at least 3 |
| Name | Trimmed length at least 2 |
| Email | Basic email regex |
| Password | 8+ characters, uppercase, lowercase, number, and special character |
| Phone | Optional `+`, 7–20 characters containing digits, spaces, parentheses, or hyphens |
| Confirm password | Exact match with password |
| Terms | Checkbox must be selected |

The password meter evaluates five rules:

1. At least 8 characters
2. One uppercase letter
3. One lowercase letter
4. One number
5. One special character

It has five bars and labels from `Very Weak` through `Very Strong`.

Backend Zod validation remains authoritative. It currently differs from the frontend: name requires 3–100 characters, username requires 3–30 characters, and phone must contain exactly 10 digits.

### Shared brand component

`src/components/auth/auth-left-design.module.jsx` renders:

- ShopSphere brand
- Registration headline and subtext
- Five static feature cards
- Trust/review indicators
- Four decorative floating shapes

It is a React JSX component despite containing `module` in its filename. It is not a CSS module.

The headline currently says to create an account even when reused on login.

## API service

### Axios instance

`src/services/api.service.js` creates one Axios client:

- Reads `NEXT_PUBLIC_API_URL`.
- Falls back to `https://ecommerce-clone-24oo.onrender.com/api/`.
- Adds a trailing slash if missing.
- Sets `withCredentials: true` so browser requests can send/receive backend cookies.
- Sets `Content-Type: application/json`.

The auth service methods use leading `/auth/...` paths. When changing URL composition, verify the final URL with and without a trailing slash.

### Auth methods

`src/services/auth.services.js` exposes:

- `login(formData)` → `POST /auth/login`
- `register(formData)` → `POST /auth/register`
- `registerSeller(formData)` → `POST /auth/register/seller`
- `registerAdmin(formData)` → `POST /auth/register/admin`
- `logout()` → `POST /auth/logout`
- `refreshToken()` → `POST /auth/gen-new-access-token`
- `resetPassword(formData)` → `POST /auth/reset-password`

The backend auth routes match these endpoints. Customer registration uses role `customer`; seller registration uses role `seller`.

The backend manages auth cookies. The frontend does not read or store token values directly. Some protected pages explicitly call `refreshToken`; this is not centralized refresh orchestration. There is no global Axios interceptor, auth context, or application-wide session restoration.

### Expected backend register payload

```js
{
  username: "string",
  name: "string",
  email: "string",
  password: "string",
  phoneNum: "string"
}
```

Expected success shape:

```js
{
  success: true,
  message: "string",
  role: "customer" | "seller" | "admin"
}
```

Login payload:

```js
{
  email: "string",
  password: "string"
}
```

## Design principles in the auth module

### Separation of concerns

Route pages adapt between backend operations and reusable forms. Form components own interaction state and validation. Services own HTTP endpoints and configuration. SCSS modules own presentation.

Why: route/page changes remain independent of form logic, API code can be reused, and visual changes do not require changing submit behavior.

### Controlled components

Inputs are driven by React state via `value` and `onChange`. This makes submit validation, touched-state behavior, form reset, loading disabling, and password visibility deterministic.

Why: controlled state gives every UI state one source of truth and supports inline feedback.

### Composition and reuse

`RegisterForm` is shared by customer and seller registration. `AuthLeftDesign` is shared across auth pages. Page callbacks select the operation instead of duplicating form markup.

Why: the form remains consistent and one validation fix applies to both registration roles.

### Progressive validation

Fields remain quiet until they are blurred or submitted. When touched, errors revalidate on change. Password edits revalidate confirmation when it has been touched.

Why: this avoids noisy errors during initial typing while providing immediate feedback after the user has interacted with a field.

### Submit-state model

The auth forms separate field errors, server errors, success feedback, and submitting state.

Why: field validation can guide individual controls while API failures appear at form level, and loading prevents duplicate submissions.

### Visual system

The auth UI uses an indigo palette:

- Primary `#6366f1`
- Primary hover `#4f46e5`
- Error `#ef4444`
- Success `#22c55e`
- Neutral text and border scales
- 6 px, 10 px, and 16 px radii
- 150 ms transitions

The left panel uses a dark indigo gradient, translucent cards, trust indicators, and animated shapes.

Why: consistent tokens and familiar card controls communicate brand cohesion and make state changes recognizable.

### Responsive behavior

The auth wrapper uses a split layout above 1024 px and stacks the brand panel and form below 1024 px. The registration name fields become one column below 480 px.

Why: this preserves an informative brand panel on desktop while avoiding cramped forms on tablets and phones.

### Accessibility

The auth module uses:

- Semantic form, section, header, and footer elements
- Associated labels
- `aria-invalid` and `aria-describedby`
- `role="alert"` for errors
- `role="status"` for success
- `aria-busy` on submits
- Accessible password toggle labels
- `aria-pressed` on toggles
- `role="progressbar"` for password strength
- `aria-hidden="true"` on decorative icons
- `:focus-visible` outlines

Why: users can discover fields, errors, loading state, password visibility, and keyboard focus through native semantics and ARIA.

## Styling architecture

Global CSS:

- `src/app/globals.css` defines universal box sizing, removes padding/margin, and makes links inherit color and remove underlining.
- `src/app/page.module.css` contains scaffold styles for the default Next.js page but is not imported by the current home page.

Auth CSS Modules:

- `components/styles/user-register.module.scss` — split auth wrapper layout
- `components/styles/register-form.module.scss` — card, fields, feedback, strength, button, and mobile form styles
- `components/styles/auth-left-design.module.scss` — brand panel, features, trust badges, and decorative animation
- `components/styles/header.module.scss` and `banner-display.module.scss` — storefront header and banner carousel
- `components/styles/header-manager.module.scss` — header settings form
- `components/admin/management.module.scss` — shared admin/seller management and product form styles
- `components/seller/seller-public-profile.module.scss` — public seller profile presentation
- `components/admin/banner/banner-manager.module.scss` and `banner-editor.module.scss` — banner management UI
- `components/shop/product-catalog.module.scss` — storefront product cards and filters

CSS Modules scope classes locally and prevent cross-component collisions. SCSS uses nesting, component-local responsive rules, state styles, and motion/reduced-motion handling.

Import styles in a component with `import styles from '...'`, then address classes through `styles.className` or bracket notation.

## Component reference

### `AuthLeftDesign`

Path: `src/components/auth/auth-left-design.module.jsx`

Static React presentation component. It does not accept props or call APIs.

### `LoginForm`

Path: `src/components/auth/login-form.jsx`

Prop:

- `onLogin(formData)` — async callback supplied by the route

State:

- `formData`
- `errors`
- `touched`
- `serverError`
- `showPassword`
- `isSubmitting`
- `isSuccess`

### `RegisterForm`

Path: `src/components/auth/register-form.jsx`

Prop:

- `onRegister(payload)` — async callback supplied by user or seller route

State:

- `formData`
- `errors`
- `touched`
- `serverError`
- `showPassword`
- `showConfirmPassword`
- `isSubmitting`
- `submitStatus`

### Storefront components

- `HeaderDisplay` fetches header content, shows configured logo/nav/auth links, and exposes a mobile menu. On API failure or missing data it renders nothing.
- `BannerDisplay` fetches published banners, displays one image-led hero at a time, auto-advances every five seconds when there are at least two banners and reduced motion is not requested, and supports manual arrows/dots.
- `ProductCatalog` fetches products and categories in parallel, filters the in-memory product list by search text/category, and renders product cards, loading skeletons, and empty/error states. It has no product-detail or cart action.

### Admin and seller components

- `RoleGate` calls `authAPIs.refreshToken()` and compares the returned role to its `role` prop. It renders a checking state, an access message/sign-in link, or its children.
- `AdminHome` links to seller, category, and banner management.
- `SellerManager` loads sellers, loads seller details on demand, and calls the approval endpoint. Approval is a backend toggle, not an idempotent “set status” call.
- `CategoryManager` creates and deletes categories and updates the local list after success.
- `BannerManager` lists all banners, status, counts, and edit links; creation is disabled at the five-banner limit.
- `BannerEditor` handles content create/update, separate image replacement, and delete confirmation.
- `ProductCreateForm` loads categories and submits product fields plus up to five files using repeated `images` multipart fields.
- `HeaderManager` edits header text, links, and optional logo upload.

## Configuration

### `jsconfig.json`

Defines `@/*` as `./src/*`. Prefer it for cross-directory imports and relative imports for nearby files.

### `next.config.mjs`

Current settings:

- `experimental.agentFeedback: true`
- `cacheComponents: true`
- `partialPrefetching: true`
- `reactCompiler: true`

These are project configuration, not generic defaults. Read `node_modules/next/dist/docs/` before changing framework APIs or conventions.

### `eslint.config.mjs`

Uses Next.js Core Web Vitals rules. It ignores `.next`, `out`, `build`, and `next-env.d.ts`.

### `.gitignore`

Ignores dependencies, Next build output, coverage, production output, environment files, debug logs, `.vercel`, and generated TypeScript metadata. `AGENTS.md` is source and should be committed.

## Public assets

`public/` contains default create-next-app SVG assets:

- `file.svg`
- `globe.svg`
- `next.svg`
- `vercel.svg`
- `window.svg`

No current source file imports them. They are not known storefront assets.

## Known incomplete or inconsistent areas

Agents changing the frontend must account for these facts:

- `/forget-password` is not implemented and renders a heading plus `LoginForm`; it is not a reset-password flow.
- `/login` links to nonexistent `/register`; use `/user-register` until a canonical alias exists.
- `/login` currently references an undefined `isLoggin()` function inside `useEffect`; remove or replace that check and route logic so the login page does not produce a runtime `ReferenceError`.
- Seller and customer registration pages end JSX children with stray semicolon text in their return output (`<... />;`). Remove the stray semicolon to keep rendering and lint behavior clean.
- Terms and privacy links point to nonexistent `/terms` and `/privacy`.
- Registration says it redirects but does not.
- Login success does not navigate or update shared auth state.
- Auth left-panel copy says account creation on login.
- `RoleGate` is client-only and protects only pages that use it; it is not a replacement for backend authorization.
- Banner create/edit pages refresh a session but do not check for the admin role in the frontend. The backend banner APIs must enforce admin authorization.
- The header settings page has no frontend role gate; its write API must enforce admin authorization.
- The backend seller-details route is not protected by auth middleware in the current route table. A frontend admin gate does not secure that endpoint.
- Admin registration exists in the service only.
- Logout and reset-password methods exist but have no mounted UI. Refresh is used by `RoleGate` and banner route pages.
- Frontend validation differs from backend Zod validation for name and phone.
- There is no global API error/refresh interceptor.
- `page.module.css` is unused.
- The header manager imports `../styles/header-manager.module.scss` from `components/admin/header/`, while the stylesheet is in `components/styles/`; this unresolved import currently blocks `next build`.
- Category/product forms depend on their backend middleware/contracts. Confirm those handlers work before diagnosing an API failure as a frontend rendering problem.
- Root layout metadata still says “Create Next App”.

Do not describe these placeholders as working features.

## Modification rules

1. Run commands from `frontend/`.
2. Change dependencies only for an actual dependency need.
3. Follow existing route and form patterns.
4. Use `"use client"` only for components that need browser/client behavior.
5. Keep HTTP endpoint logic in `src/services/`.
6. Keep form state and field validation near the relevant form unless adding a shared auth store.
7. Keep visual presentation in CSS Modules/Sass.
8. Reuse existing accessible label, error, status, loading, and focus patterns.
9. Never log passwords or token values.
10. Do not move access/refresh tokens into React state or `localStorage` unless deliberately redesigning the auth architecture.
11. Preserve backend cookie/session behavior unless the integration contract changes in both frontend and backend.
12. Route groups `(auth)` and `(dashboard)` do not appear as URL segments.
13. Update this guide when routes, auth behavior, API contracts, or design decisions change.

## Verification

Run:

```bash
npm run lint
npm run build
```

For auth changes, verify:

- `/login`
- `/user-register`
- `/seller-register`
- Empty, invalid, and mismatched field submission
- Password strength behavior
- Loading and duplicate-submit prevention
- Success and backend-error feedback
- Layout at widths around 480 px and 1024 px
- Keyboard focus and screen-reader labels
- `NEXT_PUBLIC_API_URL` behavior with and without a trailing slash
- Backend CORS and cookie configuration

## Verified implementation details and current feature flows

This section is the current implementation reference. Where earlier auth-focused notes above describe the homepage, dashboard, or API wrapper as placeholders, use the current route table and details in this section.

### Exact source-file responsibility map

- `src/app/layout.js`
  - Shared root layout for every App Router route.
  - Imports global CSS and loads Geist/Geist Mono through `next/font/google`.
  - Metadata is still the create-next-app default title and description.
  - It does not provide an auth provider or session bootstrap.
- `src/app/page.js`
  - Composes `HeaderDisplay`, `BannerDisplay`, and `ProductCatalog` in that order.
- `src/app/(auth)/login/page.js`
  - `"use client"` adapter page.
  - Imports the shared auth split layout styles and both auth presentation components.
  - Calls `authAPIs.login(formData)`.
- `src/app/(auth)/user-register/page.js`
  - `"use client"` adapter page for customers.
  - Calls `authAPIs.register(formData)`.
- `src/app/(auth)/seller-register/page.js`
  - `"use client"` adapter page for sellers.
  - Calls `authAPIs.registerSeller(formData)`.
- `src/app/(auth)/forget-password/page.js`
  - Placeholder route.
  - Displays an unfinished heading and reuses `LoginForm`; it does not implement forgot-password behavior.
- `src/app/(dashboard)/admin/page.js`, `admin/sellers/page.js`, `admin/categories/page.js`
  - Compose admin screens inside `RoleGate role="admin"`.
- `src/app/(dashboard)/seller/products/new/page.js`
  - Composes `ProductCreateForm` inside `RoleGate role="seller"`.
- `src/app/(dashboard)/banners/*`
  - List/create/edit banners. Pages call the refresh endpoint, but do not perform a frontend role comparison.
- `src/app/(dashboard)/header/page.js`
  - Renders `HeaderManager` without a frontend role gate.
- `src/components/admin/role-gate.jsx`
  - Calls the refresh-token endpoint and compares its returned role to the requested role; this is a client UI gate only.
- `src/components/admin/admin-home.jsx`, `seller-manager.jsx`, `category-manager.jsx`
  - Admin section links, seller account actions, and category management UI.
- `src/components/admin/banner/banner-maneger.jsx` and `banner-editor.jsx`
  - Banner list and create/edit/delete UI. The filename `banner-maneger.jsx` is intentionally spelled this way in source.
- `src/components/seller/product-create-form.jsx`
  - Seller product form with category loading and repeated product image uploads.
- `src/components/seller/seller-public-profile.jsx`
  - Loads and displays the safe public fields from an approved, active seller profile.
- `src/components/shop/product-catalog.jsx`
  - Public product/category fetch, search, client-side category filtering, product cards, and seller-profile links when the product has a seller ID.
- `src/components/header/header-display.jsx` and `banner-display.jsx`
  - Public header and published banner display.
- `src/services/seller.services.js`, `catalog.services.js`, `banner.services.js`, `header.services.js`
  - Feature-specific API wrappers around the shared Axios client.
- `src/components/auth/login-form.jsx`
  - Contains login field state, touched state, validation, submit state, success/error state, and password visibility.
- `src/components/auth/register-form.jsx`
  - Contains shared customer/seller registration state and validation.
  - It does not itself know whether the caller is registering a customer or seller; the route supplies `onRegister`.
- `src/components/auth/auth-left-design.module.jsx`
  - Static branding and marketing component.
- `src/components/styles/*.scss`
  - The visual implementation for the auth forms and brand panel.
- `src/services/api.service.js`
  - Owns one Axios instance and public API URL configuration.
- `src/services/auth.services.js`
  - Owns the auth endpoint method names and response extraction.

### Rendering and client boundary

All auth pages and auth form components use client-side React behavior:

- State and event handlers require the `"use client"` boundary.
- `RootLayout` remains a server layout.
- There is no client-auth context wrapping the layout.
- There is no server-side session check in a page or middleware file.
- The frontend does not call `cookies()` or read `document.cookie`; token cookies are left to browser/backend handling.

### Exact login behavior

`LoginForm` owns these states:

- `formData`: `{ email, password }`
- `errors`: current field error strings
- `touched`: fields the user has blurred or submitted
- `serverError`: API error text
- `showPassword`: password visibility
- `isSubmitting`: disables controls and shows the submit spinner
- `isSuccess`: shows success status

Submit behavior:

1. `preventDefault()` disables browser-native submission.
2. Email is validated with `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
3. Password only needs to be non-empty in the login form.
4. All fields are touched and validation is run.
5. The callback receives `{ email: formData.email.trim(), password: formData.password }`.
6. The service posts to `/auth/login`.
7. Success clears email/password and sets success state.
8. Failure prefers `response.data.error`, then `response.data.message`, then the Axios/JS error message.
9. There is no navigation or auth-state update after success.

The login submit button and fields are disabled during the request, preventing duplicate input and submission.

The `/login` page itself currently contains an `useEffect` that calls undefined `isLoggin()`. This is a runtime implementation defect and must be corrected before describing login-page mounting as healthy. Keep the mounted login callback and `LoginForm` behavior separate from a future centralized session check.

### Exact registration behavior

`RegisterForm` owns:

- `username`
- `name`
- `email`
- `phoneNum`
- `password`
- `confirmPassword`
- `terms`

Frontend validation:

- Username: trimmed length of at least 3.
- Name: trimmed length of at least 2.
- Email: must match the basic email regex.
- Password: all five password rules must pass.
- Phone: optional leading `+`, then 7–20 characters consisting of digits, spaces, `(`, `)`, or `-`.
- Confirm password: exact value match.
- Terms: checkbox must be true.

Password strength calculates five independent rules:

1. 8 or more characters.
2. Uppercase letter.
3. Lowercase letter.
4. Number.
5. Special character matching `[!@#$%^&*]`.

The meter labels and colors contain an extra `"Very Strong"`/green entry, but the meter has five bars and five possible rule counts. Counts 0–5 can occur; for count 5 the 5th bar uses the green `"Strong"`-associated color while the label array's index 4 resolves to `"Strong"`, not `"Very Strong"`. Count 0 also intentionally uses the first label. Password-strength copy should be interpreted with the actual implementation rather than the label array length.

The payload sent to the backend excludes `confirmPassword` and `terms`:

```js
{
  username,
  name,
  email,
  password,
  phoneNum
}
```

The seller and customer routes provide the same form, but call different auth service methods. Role choice therefore stays in the route/service boundary and is never submitted as a form field.

### Auth design principles with implementation rationale

#### Feature-oriented composition

The auth UI is composed around route adapters plus reusable auth components. Route pages decide the operation, while forms decide interaction.

Why: customer and seller registration share 95% of their UI and validation, while login remains a different form but can reuse the same layout and feedback CSS.

#### Container/presentation separation

Route pages act as container-like adapters:

- Call auth services.
- Pass callbacks into presentation components.

`LoginForm`, `RegisterForm`, and `AuthLeftDesign` own presentation and/or interaction:

- Do not import auth services themselves.
- Do not directly know backend URL structures.

Why: HTTP integration can change without rewriting form markup, and form behavior can be tested independently of endpoint configuration.

#### Controlled form state

Every form input is represented by React state. The touched and errors maps are separate.

Why: onChange can update data and only revalidate touched fields; onBlur marks interaction; submit marks every field touched; and success can clear the form in one operation.

#### Boundary validation plus server authority

The frontend performs fast UX validation. The backend Zod and Mongoose layers remain authoritative.

Current mismatch: the frontend is less strict than the backend for name and phone:

- Frontend name: 2+ characters.
- Backend name: 3–100 characters.
- Frontend phone: flexible 7–20 character formatting.
- Backend phone: exactly 10 digits.

Why: frontend validation improves immediate feedback, but the backend must reject invalid data even if a client bypasses the UI.

#### Fail-safe submit UX

Submitting disables fields and buttons, guards duplicate submissions, prevents native submission, and resets loading in `finally`.

Why: network latency cannot produce a second uncontrolled submission and API outcomes always resolve loading state.

#### Feedback separation

The module separates:

- Inline field errors.
- Form-level API success.
- Form-level API error.
- Password-strength hints.
- Busy state.

Why: users get both field-specific guidance and request-level failure/success information without mixing them into one state.

#### Progressive disclosure and accessibility

Password visibility is local UI state. Password strength appears only after a value exists. Validation is quiet before touch and increasingly immediate afterward.

Why: the interface avoids early noise and gives keyboard/screen-reader users native and ARIA-visible state.

#### Styling separation

SCSS Modules scope auth styles to components. Shared Sass variables reproduce a consistent indigo visual system. Global CSS remains limited to baseline reset and link behavior.

Why: auth classes cannot collide with unrelated future pages and visual variants remain local.

### API integration contract

`api.service.js`:

- Reads `NEXT_PUBLIC_API_URL`.
- Falls back to `https://ecommerce-clone-24oo.onrender.com/api/`.
- Normalizes the base URL to end in `/`.
- Sets `withCredentials: true`.
- Defaults `Content-Type` to `application/json`; multipart feature methods pass `FormData` and request multipart handling.
- Creates a module-level Axios client.

`auth.services.js` maps methods to backend routes:

| Frontend method | HTTP call |
|---|---|
| `login` | `POST /auth/login` |
| `register` | `POST /auth/register` |
| `registerSeller` | `POST /auth/register/seller` |
| `registerAdmin` | `POST /auth/register/admin` |
| `logout` | `POST /auth/logout` |
| `refreshToken` | `POST /auth/gen-new-access-token` |
| `resetPassword` | `POST /auth/reset-password` |

The instance sets `withCredentials: true`, which allows the browser to send/receive cookies for cross-origin API calls when backend CORS and cookie attributes are also configured correctly. No request/response interceptor is configured.

No interceptor retries expired access tokens or handles global `401/403` responses.

Feature service paths below are relative to the configured API base URL:

| Service method | HTTP endpoint | Expected response fields / use |
|---|---|---|
| `headerAPIs.get()` | `GET /header` | Header display reads `data`; missing/failing header currently hides the storefront header |
| `headerAPIs.update(formData)` | `POST /header` | Multipart fields include `searchPlaceholder`, `registerLabel`, JSON strings `navLinks` and `authLinks`, and optional `logo` |
| `bannerAPIs.get()` | `GET /banner` | Public published banners; storefront reads `banners` with a `data` fallback |
| `bannerAPIs.getAll()` | `GET /banner/all-banners` | Admin banner list reads `data` |
| `bannerAPIs.post(formData)` | `POST /banner/create-banner` | Multipart banner fields and file field `banner` |
| `bannerAPIs.patch(id, data)` | `PATCH /banner/update-banner-content/:id` | JSON content/status update |
| `bannerAPIs.patchImage(id, formData)` | `PATCH /banner/update-banner-image/:id` | Multipart replacement image field `banner` |
| `bannerAPIs.delete(id)` | `DELETE /banner/delete-banner/:id` | Admin delete |
| `sellerAPIs.getAll()` | `GET /admin/get-all-sellers` | Admin seller list reads `sellers` |
| `sellerAPIs.getAnyById(id)` | `GET /seller/any/:id` | Admin seller manager loads the selected account; backend allows its owner or an admin |
| `sellerAPIs.getApprovedById(id)` | `GET /seller/:id` | Public seller profile reads `seller`; backend rejects sellers that are not approved and active |
| `sellerAPIs.toggleApproval(id)` | `PATCH /admin/update-seller-approval/:id` | Sends `{}`; response `seller.isApproved` is the new toggled value |
| `categoryAPIs.getAll()` | `GET /categories` | Public categories in `data` |
| `categoryAPIs.create(data)` | `POST /categories/create-category` | Admin JSON body `{ categoryType, description }`; response category in `data` |
| `categoryAPIs.delete(id)` | `DELETE /categories/delete-category/:id` | Admin delete |
| `productAPIs.getAll()` | `GET /products` | Public products in `products` |
| `productAPIs.create(formData)` | `POST /products/create-product` | Seller multipart fields `productName`, `description`, `price`, `stock`, `category`; repeat `images` for each file |

The services return `response.data` and allow Axios errors to propagate; components translate API response messages to user-facing alerts. Avoid duplicating endpoint strings in UI components.

### Storefront flow

```text
GET /
  -> HeaderDisplay -> headerAPIs.get() -> GET /header
  -> BannerDisplay -> bannerAPIs.get() -> GET /banner (published only)
  -> ProductCatalog -> productAPIs.getAll() + categoryAPIs.getAll()
```

- `HeaderDisplay` uses configured `navLinks`, `authLinks`, `searchPlaceholder`, and logo URL. The search field is display-only; it is not wired to catalog search. Its mobile menu toggles at the responsive breakpoint.
- `BannerDisplay` renders one hero at a time with an image, overlay, content, and optional button link. It advances every 5 seconds if at least two banners exist and the browser has not requested reduced motion. Arrow and dot controls allow manual selection; the interval restarts after slide changes.
- `ProductCatalog` loads product and category lists with `Promise.all`. Search and category filtering are in-memory. Category references may be either a populated object or an ID. Product cards show the first image, category label, description, price, and stock state.
- Product cards link to `/seller/[id]` when a seller ID is present. The profile page calls `GET /seller/:id`, handles loading and unavailable states, and renders only the seller's name and username.
- The shop currently has no product details route, cart, checkout, pagination, sorting, or add-to-cart action. Banner links can point to paths that may not yet be implemented.

### Admin and seller workflows

- Admin home (`/admin`) links to sellers, categories, and banner management.
- Seller manager fetches all sellers, fetches a selected account on demand through `/seller/any/:id`, and invokes a toggle endpoint for approval/revocation. It updates the local list from the response rather than refetching the whole list.
- Category manager fetches public categories, creates categories with a JSON body, and deletes with a confirmation dialog. Creation/deletion are admin operations.
- Banner management fetches all banners, differentiates `published` and `draft`, shows the maximum of five, and disables creation when the loaded count reaches five. The editor loads a banner from that list, PATCHes content separately from an optional image replacement, and exposes delete with confirmation. Banner images use the multipart field name `banner`.
- Product creation fetches categories, requires a selected category, and posts scalar fields plus one to five image files under repeated `images` keys. The UI limits each file to 2 MB. After successful creation it clears the form; it does not navigate away.
- `RoleGate` is a UX check based on the role returned by the refresh-token endpoint. It does not protect server rendering or secure API requests. Each backend endpoint must enforce its own access rules.

### Backend contract caveats to verify

- Seller list and approval operations require an admin. `/seller/any/:id` uses backend access-token validation and owner-or-admin authorization; the admin management screen is additionally client-gated.
- The legacy backend `GET /admin/get-seller/:id` route does not apply token/admin middleware and is not used by the current frontend. Public `GET /seller/:id` intentionally has no login requirement but currently returns the raw seller record; the frontend must only render public profile fields and never display or log credentials.
- Banner management UI relies on backend admin authorization. Banner pages themselves refresh a token but do not compare the returned role.
- Header settings UI does not use a role gate; protect writes at the API.
- Frontend registration accepts a two-character name and flexible phone formatting, while backend registration requires name length 3–100, username length 3–30, and exactly 10 phone digits.
- Category creation depends on the backend validation middleware matching its Zod schema API. If it returns a validation error before the controller, inspect that backend middleware rather than changing the frontend payload without evidence.
- Product create UI follows the documented multipart contract. If it fails, inspect backend upload middleware and Zod `safeParse` handling; those are outside frontend responsibility.

### CSS and responsive behavior supplement

The split layout is composed by `user-register.module.scss`:

- One column by default.
- Two columns at `min-width: 1024px`.
- Left-to-right branding/form proportions are `1.1fr / 0.9fr`.

`auth-left-design.module.scss`:

- Hides overflow and uses a dark indigo gradient.
- Moves to 40vh minimum height at `max-width: 1024px`.
- Reduces heading and feature spacing for narrower screens.
- Uses floating decorative circles with transform/rotation animation.

`register-form.module.scss`:

- Uses a centered card and 150 ms transitions.
- Has error, success, loading, focus, and hover states.
- Switches the name row to one column at `max-width: 480px`.
- Uses a 2 px/36 px password toggle affordance and visible focus rings.

The global stylesheet only defines box sizing and link reset. It does not establish the body font or default theme; most auth typography comes from component CSS and the root font variables.

### Current route and integration inconsistencies

- `AuthLeftDesign` copy says "Create your account" even in login and forget-password placeholders.
- The login form links to `/register`, but the implemented route is `/user-register`.
- The login page calls an undefined `isLoggin()` helper from `useEffect`; this is not a completed route-guard implementation.
- User and seller registration page returns contain stray semicolon text after the form component.
- Customer/seller forms link to `/login`, which exists.
- Terms and privacy links lead to routes that do not exist.
- Registration success is marked but no redirect occurs.
- Login success is marked but no auth context, navigation, or dashboard state changes.
- `/forget-password` renders a heading and `LoginForm`, so it is not a reset flow.
- `RoleGate` is a client-side UI gate. Backend APIs remain responsible for actual authorization.
- Banner list/create/edit pages do not compare the returned role to `admin`; they rely on API authorization.
- Header settings have no frontend role gate.
- The legacy backend `GET /admin/get-seller/:id` route lacks auth middleware, but the current seller manager uses `/seller/any/:id` instead. The public seller profile uses `/seller/:id` and only renders the name and username.
- Admin registration is available only in `auth.services.js`; no page uses it.
- Logout and reset-password service methods have no mounted UI. Refresh is used by `RoleGate` and banner route pages.
- Registration catches and logs the full Axios error in the browser console. This can expose backend response details and should be reviewed for sensitive-data logging.
- Login and registration success do not persist or expose role from the response to shared state. `RoleGate` obtains role through token refresh instead.
- Root metadata remains “Create Next App”.
- `src/app/page.module.css` is not imported by `src/app/page.js`.
- `public/` assets are scaffold assets; no current auth or page code imports them.
- `HeaderManager` has a stale relative stylesheet import that currently prevents the production build from resolving its module.
- Category-create frontend integration calls the provided endpoint; verify its backend validation middleware because the frontend cannot compensate for a backend handler/schema mismatch.
- The guide and source use both relative imports and `@/*` imports. Nearby files can continue the existing style, while cross-directory imports may use `@/*`.

### Adding a real frontend auth flow safely

Before implementing real authenticated navigation:

1. Define whether auth state comes from a session endpoint, cookie inspection, or route guard.
2. Confirm Axios `withCredentials: true` and backend CORS credentials for cross-origin use.
3. Add one session/auth provider at the layout boundary only if all routes need shared auth state.
4. Define redirect targets for customer, seller, and admin roles.
5. Add protected-route or layout groups rather than guards inside individual forms.
6. Replace placeholder terms/privacy routes or remove the links.
7. Make frontend name/phone validation match backend Zod exactly, or intentionally document the UX/server difference.
8. Wire login success to a role-aware redirect.
9. Wire logout to clear UI auth state and redirect to login.
10. Implement refresh centrally so every API call shares one retry policy.
11. Implement reset-password UI before documenting it as working.

### Verification checklist for the current frontend

Run from `frontend/`:

```bash
npm run lint
npm run build
npm run dev
```

Manual verification should cover:

- `/`
- `/login`
- `/user-register`
- `/seller-register`
- `/forget-password`
- Invalid, empty, mismatched, and valid auth submissions.
- Password strength for 0–5 rules.
- Password visibility toggles.
- Backend `400/401/403/500` response extraction.
- Mobile layout at 480 px and split layout at 1024 px.
- Keyboard focus and ARIA error/status announcements.
- Browser network cookies with the actual frontend origin and API origin.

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
