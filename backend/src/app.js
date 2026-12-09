const express = require("express");
const cors = require("cors");
const app = express();
const cookieParser = require("cookie-parser");

const apiRoutes = require("./routes/post.routes.js");
const authRouter = require("./modules/auth/auth.routes.js");
const headerRouter = require("./modules/header/header.routes.js");
const bannerRouter = require("./modules/banner/banner.routes.js");

app.use(cors({
	origin: process.env.FRONTEND_URL || "http://localhost:3000",
	credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth",authRouter);
app.use("/api/header",headerRouter);
app.use("/api/banner",bannerRouter);

module.exports = app;