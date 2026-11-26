const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes/post.routes");
const app = express();

app.use(cors());
app.use("/api",apiRoutes)

module.exports=app;