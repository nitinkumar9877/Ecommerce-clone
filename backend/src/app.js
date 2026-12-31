
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { randomUUID } = require("node:crypto");
const logger = require("./utils/logger.js");

const app = express();

app.use((req, res, next) => {
    const suppliedRequestId = req.get("x-request-id");
    req.requestId = typeof suppliedRequestId === "string" &&
        /^[A-Za-z0-9._~-]{1,128}$/.test(suppliedRequestId)
        ? suppliedRequestId
        : randomUUID();
    res.setHeader("X-Request-ID", req.requestId);
    next();
});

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

const isProduction = process.env.NODE_ENV === "production";
const defaultOrigins = isProduction
    ? []
    : ["http://localhost:3000"];
const trustedOrigins = new Set([
    ...allowedOrigins,
    ...defaultOrigins
]);

app.use(cors({
    origin: (origin, callback) => {
        if (
            !origin ||
            trustedOrigins.has(origin)
        ) {
            return callback(null, true);
        }
        const error = new Error("Origin is not allowed");
        error.statusCode = 403;
        return callback(error);
    },
    credentials: true,
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Idempotency-Key",
        "Idempotency-Key",
        "X-Request-ID"
    ],
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
}));

// 2. STRIPE WEBHOOK - MUST BE BEFORE express.json()
app.use(
    "/api/payment/webhook",
    express.raw({ type: "*/*" }),
    stripeWebhook
);

// 3. Normal body parsing middleware
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");

    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        return next();
    }

    const origin = req.get("origin");
    const referer = req.get("referer");
    let source = origin;
    if (!source && referer) {
        try {
            source = new URL(referer).origin;
        } catch {
            source = null;
        }
    }
    if (source && !trustedOrigins.has(source)) {
        return res.status(403).json({
            success: false,
            message: "Origin is not allowed"
        });
    }
    return next();
});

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

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }
    const isMulterError = error.name === "MulterError";
    const statusCode = error.statusCode || error.status || (
        isMulterError
            ? error.code === "LIMIT_FILE_SIZE" ? 413 : 400
            : 500
    );
    const errorId = req.requestId || randomUUID();
    if (statusCode >= 500) {
        logger.error("Unhandled application error", {
            errorId,
            requestId: req.requestId,
            method: req.method,
            path: req.originalUrl,
            error: error.message,
            code: error.code
        });
    }
    res.status(statusCode).json({
        success: false,
        message: isMulterError
            ? error.code === "LIMIT_FILE_SIZE"
                ? "Uploaded file must not exceed 2 MB"
                : "Invalid file upload"
            : statusCode === 500 ? "Internal server error" : error.message,
        ...(statusCode >= 500 && { errorId })
    });
});

// 5. Export application
module.exports = app;
