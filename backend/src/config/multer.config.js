const multer = require("multer");
const AppError = require("../utils/app-error.js");

const allowedImageTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
]);

const uploadImgMulter = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024 // Maximum 2 MB
    },
    fileFilter: (req, file, callback) => {
        if (allowedImageTypes.has(file.mimetype)) {
            return callback(null, true);
        }
        return callback(
            new AppError(
                "Only JPEG, PNG, and WebP images are allowed",
                400,
                "INVALID_IMAGE_TYPE"
            )
        );
    }
});
module.exports = { uploadImgMulter };
