const express = require("express");
const cors = require("cors");
const app = express();
const cookieParser = require("cookie-parser");

const apiRoutes = require("./routes/post.routes");

app.use(cors({
	origin: process.env.FRONTEND_URL || "http://localhost:3000",
	credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api",apiRoutes);

module.exports=app;