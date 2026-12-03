const multer = require("multer");
const path = require("path");
const fs = require("fs");

const allowedImageTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
]);

const uploadDir = path.join(__dirname, "../../uploads");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const uploadImgMulter = multer({
    storage: multer.diskStorage({
        destination: (req, file, callback) => {
            callback(null, uploadDir);
        },

        filename: (req, file, callback) => {
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
            const ext = path.extname(file.originalname).toLowerCase();
            const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
            callback(null, filename);
        }
    }),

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

module.exports = uploadImgMulter;
