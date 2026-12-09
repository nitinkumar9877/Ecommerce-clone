const { router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware");
const { requireAdmin } = require("../../middleware/role.middleware");
const { uploadImgMulter } = require("../../config/multer.config");
const { createBanner } = require("./banner.controller");
const { bannerValidationMiddleware } = require("./banner.middleware");

const bannerRouter = router();
bannerRouter.post("create-banner", validateAccessToken, requireAdmin, uploadImgMulter.single("banner"), bannerValidationMiddleware, createBanner);


module.exports = bannerRouter;