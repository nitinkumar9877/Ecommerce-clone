const { Router } = require("express");
const { createOrUpdateHeader, getMyHeader } = require("./header.controller.js");
const { headerValidationMiddleware } = require("../../middleware/header.middleware.js");
const { validateAccessToken } = require("../../middleware/auth.middleware.js");
const { requireAdmin } = require("../../middleware/role.middleware.js");
const { uploadImgMulter } = require("../../config/multer.config.js");

const headerRouter = Router();
headerRouter.post("/", validateAccessToken, requireAdmin, uploadImgMulter.single("logo"), headerValidationMiddleware, createOrUpdateHeader);
headerRouter.get("/", getMyHeader);

module.exports = headerRouter;