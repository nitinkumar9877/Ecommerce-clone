# Frontend Agent Memory - Ecommerce CMS Project

## Project Overview
This is the **Frontend** for a CMS Ecommerce Platform built with **Next.js 16** (App Router), React 19, and Sass. The platform supports three user roles with dedicated dashboards:
- **Customer/Buyer**: Browse products, purchase, wishlist, account management
- **Seller**: Manage products, seller dashboard, sales analytics
- **Admin**: Full CMS control - manage homepage (headers, banners), users, categories, sellers

## Tech Stack
- **Framework**: Next.js 16.4.6 (App Router, React 19.3.0)
- **Styling**: Sass/SCSS with CSS Modules
- **HTTP Client**: Axios with interceptors
- **Fonts**: Geist (Sans & Mono) via next/font
- **Images**: Next.js Image optimization with ImageKit domains
- **State**: React hooks (useState, useEffect, useRef, useCallback)
- **Routing**: Next.js App Router with route groups

## Project Structure
```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.js                 # Root layout with Geist fonts
│   │   ├── globals.css               # Global styles (reset only)
│   │   ├── page.js                   # Redirects to /home
│   │   ├── (auth)/                   # Auth route group
│   │   │   ├── login/
│   │   │   │   ├── page.js           # Login page (353 lines)
│   │   │   │   └── loginpage.module.scss
│   │   │   ├── register/             # Empty - needs implementation
│   │   │   ├── forgot-password/      # Empty - needs implementation
│   │   │   ├── reset-passwor/        # Empty - needs implementation (typo in folder name)
│   │   │   └── seller/               # Empty - needs implementation
│   │   ├── (dashboard)/              # Dashboard route group
│   │   │   ├── admin/
│   │   │   │   └── dashboard/
│   │   │   │       └── page.js       # Empty - needs implementation
│   │   │   ├── customer/
│   │   │   │   └── dashboard/
│   │   │   │       └── page.js       # Empty - needs implementation
│   │   │   └── seller/
│   │   │       └── dashboard/
│   │   │           └── page.js       # Empty - needs implementation
│   │   ├── (main)/                   # Main public route group
│   │   │   └── home/
│   │   │       ├── page.js           # Home page (Header + Banner)
│   │   │       ├── banner.home.js    # Banner carousel component
│   │   │       ├── banner.module.css # Banner styles
│   │   │       ├── banner.module.scss # Empty
│   │   │       ├── products.jsx      # Empty - needs implementation
│   │   │       └── products.module.scss # Empty
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   └── header.js         # Dynamic header from CMS
│   │   │   └── stylesheets/
│   │   │       └── header.module.scss # Header styles
│   │   └── services/
│   │       ├── api.service.js        # Axios instance with base URL
│   │       └── getApi/
│   │           ├── headerAndFooter.js # getHeader() API call
│   │           └── homepage.service.js # getBanner() API call
├── public/                           # Static assets (SVGs)
├── next.config.mjs                   # Next.js config (ImageKit domains, experimental features)
├── package.json
├── jsconfig.json                     # Path aliases (@/*)
├── eslint.config.mjs
└── .env.local                        # NEXT_PUBLIC_API_URL
```

## Key Components

### 1. Header Component (`src/app/components/common/header.js`)
- **Dynamic CMS-driven**: Fetches header config from `/api/header`
- **Responsive**: Mobile hamburger menu, desktop navigation
- **Features**:
  - Logo from CMS (ImageKit URL)
  - Navigation links from CMS (navLinks array)
  - Auth buttons from CMS (authLinks array) with signup dropdown
  - Skeleton loading states
  - Click-outside detection for dropdowns
  - Mobile menu toggle
- **Styling**: `header.module.scss` - Dark gradient theme, sticky, z-index 1000

### 2. Banner Carousel (`src/app/(main)/home/banner.home.js`)
- **Auto-playing carousel** with progress bar
- **Features**:
  - Fetches published banners from `/api/banner`
  - Keyboard navigation (Arrow keys)
  - Touch/swipe support
  - Hover pause
  - Progress bar animation
  - Dot indicators
  - CTA buttons with links
  - Skeleton loading
- **Styling**: `banner.module.css` - Dark gradient theme, 520px height, smooth transitions

### 3. Home Page (`src/app/(main)/home/page.js`)
- Simple composition: `<Header />` + `<Banner />`

### 4. Login Page (`src/app/(auth)/login/page.js`) - 353 lines
- **Modern UI** with animated background orbs
- **Features**:
  - Email/password form with validation
  - Show/hide password toggle
  - Remember me checkbox
  - Forgot password link
  - Social login buttons (Google, GitHub - placeholder)
  - Toast notifications (success/error)
  - Loading states with spinner
  - Keyboard accessible (ARIA attributes)
  - Auto-focus email field
- **Styling**: `loginpage.module.scss` - Glassmorphism card, floating orbs animation

## Services Layer

### API Service (`src/app/services/api.service.js`)
```javascript
// Axios instance with baseURL from NEXT_PUBLIC_API_URL
// Automatically adds trailing slash
// Throws error if env var not defined
```

### Homepage Service (`src/app/services/getApi/homepage.service.js`)
```javascript
export const getBanner = async () => {
  // GET /api/banner
  // Returns { success, message, banner: [...] }
}
```

### Header Service (`src/app/services/getApi/headerAndFooter.js`)
```javascript
export const getHeader = async () => {
  // GET /api/header
  // Returns { success, message, header: { logo, navLinks, authLinks } }
}
```

## Design System & Theme

### Color Palette (from SCSS/CSS)
- **Primary Dark**: `#0f0f1a`, `#1a1a2e`, `#16213e` (gradients)
- **Header Gradient**: `linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)`
- **Banner Gradient**: `linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)`
- **Accent Gold**: `#d4a843` (buttons, highlights, progress bars)
- **Accent Gold Hover**: `#e8c56d`
- **Text Primary**: `#ffffff`, `#e8e8e8`
- **Text Muted**: `#a0a0a0`, `#888`
- **Error Red**: `#ff4757`
- **Success Green**: `#2ed573`
- **Glassmorphism**: `rgba(255,255,255,0.05-0.1)` with `backdrop-filter: blur(10-20px)`
- **Borders**: `rgba(212,168,67,0.2-0.3)`

### Typography
- **Font**: Geist Sans (variable) + Geist Mono
- **Headings**: 600-700 weight, clamp() responsive sizing
- **Body**: 400-500 weight, 1.6 line-height

### Component Patterns
- **Cards**: Glassmorphism with subtle borders, hover lift effects
- **Buttons**: Gold gradient backgrounds, scale/translate hover, focus-visible rings
- **Inputs**: Floating label pattern, gold focus rings, error states
- **Skeletons**: Pulse animation with gradient shimmer
- **Transitions**: `cubic-bezier(0.25, 0.46, 0.45, 0.94)` for smooth motion

### Responsive Breakpoints
- **Mobile**: ≤480px, ≤768px
- **Tablet**: ≤1024px
- **Desktop**: >1024px
- **Container**: max-width 1400px (header), 1920px (banner)

## Route Groups (Next.js App Router)
- **`(auth)`**: Public auth pages - no layout wrapper
- **`(dashboard)`**: Protected dashboards - will need auth layout wrapper
- **`(main)`**: Public marketing pages - shared header/banner

## Environment Configuration
```env
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:2222/api/
```

### Next.js Config (`next.config.mjs`)
- **ImageKit domain**: `ik.imagekit.io` allowed for next/image
- **Experimental features**: 
  - `agentFeedback: true`
  - `cacheComponents: true`
  - `partialPrefetching: true`
  - `reactCompiler: true`

## Path Aliases (`jsconfig.json`)
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

## Current State & Missing Features

### ✅ Implemented
- Header with CMS-driven content
- Banner carousel with full features
- Login page with modern UI
- API service layer
- Basic routing structure
- Responsive design system

### ❌ Not Implemented (Empty Files)
- **Register page** (`/auth/register/page.js`)
- **Forgot password** (`/auth/forgot-password/page.js`)
- **Reset password** (`/auth/reset-passwor/page.js` - typo in folder)
- **Seller registration** (`/auth/seller/page.js`)
- **Admin dashboard** (`/dashboard/admin/dashboard/page.js`)
- **Customer dashboard** (`/dashboard/customer/dashboard/page.js`)
- **Seller dashboard** (`/dashboard/seller/dashboard/page.js`)
- **Products listing** (`/home/products.jsx`)
- **Product detail page**
- **Cart/Checkout flow**
- **Wishlist UI**
- **Order history**
- **Seller product management UI**
- **Admin CMS UI** (header/banner editor)
- **Category browsing**
- **Search functionality**

### 🔧 Known Issues
1. **Folder typo**: `reset-passwor` should be `reset-password`
2. **No auth context/provider** - need React Context for user state
3. **No protected routes** - dashboard pages accessible without auth
4. **No token management** - need to handle access/refresh tokens
5. **API calls only for header/banner** - no product, auth, or dashboard APIs
6. **No form library** - using raw React state (consider react-hook-form)
7. **No toast system** - only local toast in login page

## CMS Integration Points

### Header CMS Data Structure (from backend)
```javascript
{
  logo: { url: "https://ik.imagekit.io/...", fileId: "..." },
  navLinks: [
    { label: "Home", href: "/home" },
    { label: "Shop", href: "/products" },
    { label: "Categories", href: "/categories" },
    { label: "About", href: "/about" }
  ],
  authLinks: [
    { label: "Login", href: "/auth/login", variant: "outline" },
    { label: "Sign Up", authButton: "signup", variant: "primary" }
  ]
}
```

### Banner CMS Data Structure
```javascript
[
  {
    _id: "...",
    title: "Summer Sale",
    description: "Up to 50% off",
    image: { url: "https://ik.imagekit.io/...", fileId: "..." },
    buttonText: "Shop Now",
    buttonLink: "/products?sale=true",
    status: "published"
  }
]
```

## Running the Frontend
```bash
cd frontend
npm install
npm run dev  # Runs on http://localhost:3000
```

## API Integration
- **Base URL**: `http://localhost:2222/api/` (from NEXT_PUBLIC_API_URL)
- **Proxy**: Direct calls to backend (CORS enabled)
- **Auth**: Cookies automatically sent with credentials (need `withCredentials: true` in axios)

## Future Development Priorities
1. **Auth Context + Protected Routes** - Foundation for all dashboards
2. **Register/Forgot Password Pages** - Complete auth flow
3. **Product Listing & Detail Pages** - Core ecommerce functionality
4. **Seller Dashboard** - Product CRUD UI
5. **Admin CMS Dashboard** - Visual header/banner editor
6. **Cart + Checkout** - Purchase flow
7. **Customer Dashboard** - Orders, wishlist, profile
8. **Search & Filtering** - Product discovery

## Design Principles for New Components
1. **Follow existing glassmorphism/dark theme**
2. **Use CSS Modules for scoping**
3. **Implement skeleton loading states**
4. **Add ARIA attributes for accessibility**
5. **Use cubic-bezier transitions**
6. **Mobile-first responsive design**
7. **Fetch data in components (client-side) or use Server Components where appropriate**
8. **Handle error/empty states gracefully**