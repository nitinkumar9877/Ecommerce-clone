const multer = require("multer");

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
        const error = new Error("Only JPEG, PNG, and WebP images are allowed");
        error.code = "INVALID_IMAGE_TYPE";
        return callback(error);
    }
});

const deleteImage = async (fileId) => imagekit.deleteFile(fileId);

module.exports = { uploadImgMulter, deleteImage };
