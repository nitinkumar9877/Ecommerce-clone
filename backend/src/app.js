
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const app = express();

// Stripe webhook controller
const {
    stripeWebhook
} = require("./modules/customer/order/payment/payment.controller.js");

// Application routes
const authRouter = require("./modules/auth/auth.routes.js");
const headerRouter = require("./modules/header/header.routes.js");
const bannerRouter = require("./modules/banner/banner.routes.js");
const productsRouter = require("./modules/products/products.routes.js");
const adminRouter = require("./modules/admin/admin.routes.js");
const categoryRouter = require("./modules/category/category.routes.js");
const sellerRouter = require("./modules/seller/seller.routes.js");
const wishlistRouter = require("./modules/wishlist/wishlist.routes.js");
const customerRoutes = require("./modules/customer/customer.routes.js");

// 1. CORS configuration
const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const defaultOrigins = [
    "http://localhost:3000",
    "https://ecommerce-clone-pied.vercel.app",
];

const vercelDeploymentOrigin =
    /^https:\/\/ecommerce-clone(?:-[a-z0-9-]+)*\.vercel\.app$/i;

app.use(cors({
    origin: (origin, callback) => {
        if (
            !origin ||
            allowedOrigins.includes(origin) ||
            defaultOrigins.includes(origin) ||
            vercelDeploymentOrigin.test(origin)
        ) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
}));

// 2. STRIPE WEBHOOK - MUST BE BEFORE express.json()
app.use(
    "/api/payment/webhook",
    express.raw({ type: "application/json" }),
    stripeWebhook
);

// 3. Normal body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 4. Application routes
app.use("/api/auth", authRouter);
app.use("/api/header", headerRouter);
app.use("/api/banner", bannerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/products", productsRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/seller", sellerRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/customer", customerRoutes);

// 5. Export application
module.exports = app;
