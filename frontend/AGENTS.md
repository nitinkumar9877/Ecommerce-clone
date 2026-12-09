# Frontend Agent Guide

This guide describes the current frontend in `frontend/`. It is the source of truth for structure, behavior, conventions, integrations, design decisions, and unfinished areas.

## Project summary

This is a Next.js 16 App Router application using React 19. It is the browser-facing part of the ShopSphere/e-commerce clone. The implemented frontend is currently concentrated in authentication:

- Placeholder home route
- Login route
- Customer registration route
- Seller registration route
- Partial placeholder forget-password route
- Shared auth forms and branded auth layout
- Axios auth API wrapper

Product browsing, cart, wishlist, checkout, dashboards, and a complete reset-password flow are not implemented in `src/`.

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

The default frontend URL is `http://localhost:3000`. The fallback API base is `http://localhost:2222/api/`.

## Directory map

```text
frontend/
├── AGENTS.md
├── README.md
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
    │   ├── (dashboard)/       # No route files currently
    │   ├── favicon.ico
    │   ├── globals.css
    │   ├── layout.js
    │   ├── page.js
    │   └── page.module.css
    ├── components/
    │   ├── auth/
    │   │   ├── auth-left-design.module.jsx
    │   │   ├── login-form.jsx
    │   │   └── register-form.jsx
    │   └── styles/
    │       ├── auth-left-design.module.scss
    │       ├── register-form.module.scss
    │       └── user-register.module.scss
    └── services/
        ├── api.service.js
        └── auth.services.js
```

Do not count `.next/` or `node_modules/` as source. They are generated and ignored.

## App Router architecture

Routes are resolved from `src/app`. Files named `page.js` create routes.

### Root layout

`src/app/layout.js` is the shared layout:

- Imports `globals.css`.
- Loads Geist and Geist Mono with `next/font/google`.
- Adds font CSS variables to `<html>`.
- Sets page metadata to create-next-app defaults.
- Renders all route content inside `<body>`.

This is a server layout and does not currently manage auth state or redirects.

### Home route

`src/app/page.js` serves `/` and currently renders only:

```text
This is the home page
```

It has no storefront behavior.

### Route groups

Parentheses denote route groups. They organize files without adding URL segments.

| Public route | Source | Status |
|---|---|---|
| `/login` | `src/app/(auth)/login/page.js` | Implemented form and API call |
| `/user-register` | `src/app/(auth)/user-register/page.js` | Implemented customer registration |
| `/seller-register` | `src/app/(auth)/seller-register/page.js` | Implemented seller registration |
| `/forget-password` | `src/app/(auth)/forget-password/page.js` | Placeholder; not a reset flow |
| `/` | `src/app/page.js` | Placeholder |

`src/app/(dashboard)/` contains no route files.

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

There is currently no auth context, Redux store, route guard, token state, cookie parser, or redirect manager in the frontend.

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

The login footer links to `/register`, but that route does not exist. The implemented registration route is `/user-register`.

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
- Falls back to `http://localhost:2222/api/`.
- Adds a trailing slash if missing.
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

The backend sets access-token, refresh-token, and device-ID cookies. The frontend does not read or store token values directly. There is no global Axios interceptor, refresh orchestration, auth context, or session restoration.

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

CSS Modules scope classes locally and prevent cross-component collisions. Sass variables and nested rules define reusable auth tokens.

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

- `/` is only a placeholder.
- `(dashboard)/` contains no routes.
- `/forget-password` is not implemented and accidentally renders `LoginForm`.
- `/login` links to nonexistent `/register`; use `/user-register` until a canonical alias exists.
- Terms and privacy links point to nonexistent `/terms` and `/privacy`.
- Registration says it redirects but does not.
- Login success does not navigate or update shared auth state.
- Auth left-panel copy says account creation on login.
- No protected routes or role-based navigation exist.
- Admin registration exists in the service only.
- Logout, refresh, and reset-password methods exist but are unwired.
- Frontend validation differs from backend Zod validation for name and phone.
- There is no global API error/refresh interceptor.
- `page.module.css` is unused.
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

## Verified current implementation supplement

This section supplements the guide above with details verified directly from the current source files. It is intended to resolve ambiguities in file behavior and naming.

### Exact source-file responsibility map

- `src/app/layout.js`
  - Shared root layout for every App Router route.
  - Imports global CSS and loads Geist/Geist Mono through `next/font/google`.
  - Metadata is still the create-next-app default title and description.
  - It does not provide an auth provider or session bootstrap.
- `src/app/page.js`
  - Renders only the text `This is the home page`.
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
  - Reuses `LoginForm` and does not implement forgot-password behavior.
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
- Falls back to `http://localhost:2222/api/`.
- Normalizes the base URL to end in `/`.
- Sets `Content-Type: application/json`.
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

The instance does not set `withCredentials: true`, and no request interceptor is configured. This is significant if frontend port `3000` calls backend port `2222`: HttpOnly cross-origin cookies require matching CORS credentials plus Axios credential support. Do not assume login/logout/refresh cookies work cross-origin until the Axios and backend cookie configuration are verified together.

No interceptor retries expired access tokens or handles global `401/403` responses.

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
- Customer/seller forms link to `/login`, which exists.
- Terms and privacy links lead to routes that do not exist.
- Registration success is marked but no redirect occurs.
- Login success is marked but no auth context, navigation, or dashboard state changes.
- `/forget-password` renders a heading and `LoginForm`, so it is not a reset flow.
- No `(dashboard)` route file exists.
- Admin registration is available only in `auth.services.js`; no page uses it.
- Logout, refresh, and reset-password service methods have no mounted UI.
- Registration catches and logs the full Axios error in the browser console. This can expose backend response details and should be reviewed for sensitive-data logging.
- Login and registration success do not persist or expose role from the response to shared state.
- Root metadata remains “Create Next App”.
- `src/app/page.module.css` is not imported by `src/app/page.js`.
- `public/` assets are scaffold assets; no current auth or page code imports them.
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
