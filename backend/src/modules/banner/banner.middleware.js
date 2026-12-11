const { bannerValidationSchema } = require("./banner.validation.js");
const { uploadImage } = require("../../middleware/files.middleware.js");
const BannerModel = require("../../model/banner.model.js");

const uploadBannerImage = (req, res, next) => {
    uploadImage.single("banner")(req, res, (error) => {
        if (!error) {
            return next();
        }

        const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message = error.code === "INVALID_IMAGE_TYPE"
            ? "Only JPEG, PNG, and WebP banner images are allowed"
            : error.code === "LIMIT_FILE_SIZE"
                ? "Banner image must not exceed 2 MB"
                : error.code === "LIMIT_UNEXPECTED_FILE"
                    ? 'Upload the banner image using the "banner" field'
                    : "Banner image upload failed";

        return res.status(statusCode).json({
            success: false,
            message,
            error: error.message
        });
    });
};

const bannerValidationMiddleware = (req, res, next) => {
    console.log("Request Content-Type:", req.headers["content-type"]);
    console.log("Request Body:", req.body);
    console.log("Request File:", req.file);
    const result = bannerValidationSchema.safeParse(req.body);
    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: "Banner validation failed",
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
    }

    req.validatedData = result.data;
    return next();
};

const bannerLimit = async (req, res, next) => {
    const bannerCount = await BannerModel.countDocuments();
    if (bannerCount >= 5) {
        const error = new Error("Maximum banner limit reached");
        error.statusCode = 409;
        return res.status(403).json({
            success: false,
            message: "Maximum banner limit reach"
        })
    };
    next();
}

const findBanner = async (req, res, next) => {
    const id = req.params.id;
    const banner = await BannerModel.findById(id);
    if (!banner) {
        return res.status(400).json({
            success: false,
            message: "Banner not found to update"
        })
    };
    req.banner = banner;
    next();
}

module.exports = {
    uploadBannerImage,
    bannerValidationMiddleware,
    bannerLimit,
    findBanner
};