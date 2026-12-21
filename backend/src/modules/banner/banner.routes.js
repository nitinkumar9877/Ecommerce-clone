const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware");
const { requireAdmin } = require("../../middleware/role.middleware");
const { createBanner, getAllbanners, updateBannerContent, getActivebanners, updateBannerImage, deleteBanner } = require("./banner.controller");
const {
    bannerValidationMiddleware,
    uploadBannerImage,
    bannerLimit,
    findBanner,
} = require("../../middleware/banner.middleware.js");

const bannerRouter = Router();

bannerRouter.post(
    "/create-banner",
    validateAccessToken,
    requireAdmin,
    bannerLimit,
    uploadBannerImage,
    bannerValidationMiddleware,
    createBanner
);

bannerRouter.get("/all-banners", validateAccessToken, requireAdmin, getAllbanners);
bannerRouter.get("/", getActivebanners);

bannerRouter.patch(
    "/update-banner-content/:id",
    validateAccessToken,
    requireAdmin,
    findBanner,
    uploadBannerImage,          // Multer must execute here
    bannerValidationMiddleware, // Zod executes after Multer
    updateBannerContent
);

bannerRouter.patch(
    "/update-banner-image/:id",
    validateAccessToken,
    requireAdmin,
    findBanner,
    uploadBannerImage,          // Multer must execute here
    updateBannerImage
);

bannerRouter.delete(
    "/delete-banner/:id",
    validateAccessToken,
    requireAdmin,
    findBanner,
    deleteBanner
);

module.exports = bannerRouter;