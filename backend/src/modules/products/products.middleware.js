const mongoose = require("mongoose");
const { uploadImage } = require("../../middleware/files.middleware");
const { isProduct } = require("./products.service");
const { createProductSchema } = require("./products.validation");
const ProductModel = require("../../model/product.model");
const userModel = require("../../model/user.model");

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
            return res.status(400).json({ error: err.message });
        }
        next();
    });
};

const checkProduct = async (req, res, next) => {
    try {
        const { id: productId } = req.params;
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
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message
        });
    }
};

const checkProductOwner = async (req, res, next) => {
    try {
        const product = req.product;
        if (product.seller.toString() !== req.user.id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Only the product owner can modify this product."
            });
        }
        req.product = product;
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message
        });
    }
};

const findSeller = async (req,res,next)=>{
    try{
        const seller = await userModel.findById(req.params.id);
        if(!seller || !seller.role === "seller"){
            throw new Error("fail to fetch seller account");
        };

        next();
    } catch(error){
        return res.status(400).json({
            success:false,
            message:"Fail to fetch the seller details",
            error:error.message
        })
    }
}

module.exports = { ProductMiddleware, uploadProductImages,checkProduct, checkProductOwner ,findSeller};