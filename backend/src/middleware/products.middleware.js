const mongoose = require("mongoose");
const { uploadImage } = require("./files.middleware.js");
const { createProductSchema } = require("../modules/products/products.validation.js");
const ProductModel = require("../model/product.model.js");
const userModel = require("../model/user.model");
const AppError = require("../utils/app-error.js");

const ProductMiddleware = (req, res, next) => {
    const { productName, description, price, stock, category } = req.body;
    if (!productName || !description || !price || !stock || !category) {
        return res.status(400).json({ error: "Missing required fields" });
    };
    const { error } = createProductSchema.safeParse(req.body);
    if (error) {
        return res.status(400).json({
            success: false,
            message: " Data Validation error",
            error: error.message
        });
    }
    next();
};

const uploadProductImages = (req, res, next) => {
    const upload = uploadImage.array("images", 5); // Limit to 5 images
    upload(req, res, (err) => {
        if (err) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return next(new AppError(
                    "Image must not exceed 2 MB",
                    413,
                    "UPLOAD_TOO_LARGE"
                ));
            }
            if (err.name === "MulterError") {
                return next(new AppError("Invalid image upload", 400, "INVALID_UPLOAD"));
            }
            return next(err);
        }
        next();
    });
};

const checkProduct = async (req, res, next) => {
    const productId = req.params?.id ?? req.body?.id ?? req.query?.id;
    if (!productId) {
        return res.status(400).json({
            success: false,
            message: "Product ID is required."
        });
    }
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid product ID."
        });
    }
    const product = await ProductModel.findById(productId);
    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found."
        });
    }
    req.product = product;
    next();
};

const checkProductOwner = async (req, res, next) => {
    const product = req.product;
    if (product.seller.toString() !== req.user.id.toString()) {
        return res.status(403).json({
            success: false,
            message: "Only the product owner can modify this product."
        });
    }
    req.product = product;
    next();
};

const findSeller = async (req, res, next) => {
    const seller = await userModel.findById(req.params.id);
    if (!seller || seller.role !== "seller") {
        throw new AppError("Seller not found", 404, "SELLER_NOT_FOUND");
    }
    next();
};

module.exports = {
    ProductMiddleware,
    uploadProductImages,
    checkProduct,
    checkProductOwner,
    findSeller
};