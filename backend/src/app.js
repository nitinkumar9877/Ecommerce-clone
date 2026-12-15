const express = require("express");
const cors = require("cors");
const app = express();
const cookieParser = require("cookie-parser");
const authRouter = require("./modules/auth/auth.routes.js");
const headerRouter = require("./modules/header/header.routes.js");
const bannerRouter = require("./modules/banner/banner.routes.js");
const productsRouter = require("./modules/products/products.routes.js");
const adminRouter = require("./modules/admin/admin.routes.js");
const categoryRouter = require("./modules/category/category.routes.js");
const sellerRouter = require("./modules/seller/seller.routes.js");

app.use(cors({
	origin: process.env.FRONTEND_URL || "http://localhost:3000",
	credentials: true
}));
app.use(cors({
	origin: process.env.FRONTEND_URL,
	credentials: true,
	allowedHeaders: [
		"Content-Type",
		"Authorization"
	],
	methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/header", headerRouter);
app.use("/api/banner", bannerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/products", productsRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/seller", sellerRouter)
module.exports = app;