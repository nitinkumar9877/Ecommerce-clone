const multer = require("multer");

const storage = multer.memoryStorage();

const imageFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!file.mimetype.startsWith("image/")) {
        const error = new Error("Invalid Image type");
        error.code = "INVALID IMAGE TYPE";
        cb(error);
    };

    cb(null, true);
};

const uploadImage = multer({
    storage,
    fileFilter: imageFilter,
    limit: {
        fileSize: 2 * 1024 * 1024
    }
})

module.exports = { uploadImage };