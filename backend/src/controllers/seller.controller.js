const imagekitConfig = require("../config/imagekit.config.js");
const ProductModel = require("../model/product.model.js")
const { printCatchError } = require("../utils/errors.utils");

const createProduct = async (req, res) => {
    const seller = req.user;
    if (seller.role !== "seller") {
        return res.status(400).json({
            success: false,
            message: "You are not allow to create Project"
        });
    };
    const { productName, description, price, stock, category } = req.body;
    if (!productName?.trim()) {
        return res.status(400).json({
            success: false,
            message: "Product name is required"
        });
    }
    if (!description?.trim()) {
        return res.status(400).json({
            success: false,
            message: "Product description is required"
        });
    }
    if (price === undefined || price === null || price === "") {
        return res.status(400).json({
            success: false,
            message: "Product price is required"
        });
    }
    if (stock === undefined || stock === null || stock === "") {
        return res.status(400).json({
            success: false,
            message: "Product stock is required"
        });
    }
    if (!category?.trim()) {
        return res.status(400).json({
            success: false,
            message: "Product category is required"
        });
    }
    const files = req.files || [];
    if (files.length === 0) {
        return res.status(400).json({
            success: false,
            message: "At least one product image is required"
        });
    }

    try {
        const uploadedImages = await Promise.all(
            files.map(async (file) => {
                const result = await imagekitConfig.upload({
                    file: file.buffer,
                    fileName: `${Date.now()}-${file.originalname}`,
                    folder: "/products"
                });

                return {
                    url: result.url,
                    fileId: result.fileId
                };
            })
        );
        const data = { productName, description, price, stock, images: uploadedImages, category, seller: seller._id };
        const response = await ProductModel.create(data);
        if (!response) {
            return res.status(400).json({
                success: false,
                message: "FAIL to upload the product"
            });
        }
        return res.status(200).json({
            success: true,
            message: "product is uploaded"
        });
    } catch (error) {
        printCatchError(error);
        return res.status(400).json({
            success: false,
            message: "FAIL to upload the product",
            error: error.message
        })
    };
};

const updateProductDetails = async (req, res) => {
    const seller = req.user;
    if (seller.role !== "seller") {
        return res.status(403).json({
            success: false,
            message: "You are not allow to update the details"
        });
    };
    const productId = req.params.id;
    if (!productId) {
        return res.status(400).json({
            success: false,
            message: "Please provide the product id"
        });
    };
    const { description, price, stock, category } = req.body;
    if (!description || !price || !stock || !category) {
        return res.status(400).json({
            success: false,
            message: "All field are require"
        })
    }
    const data = { description, price, stock, category };
    try {
        const product = await ProductModel.findById(productId);
        if (!product) {
            return res.status(400).json({
                success: false,
                message: "Product not found"
            })
        }
        if (product.seller.toString() !== seller._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Only Product auther have permisson to update the product details"
            })
        }
        const response = await ProductModel.findByIdAndUpdate(productId, data, { new: true });
        if (!response) {
            return res.status(500).json({
                success: false,
                message: "Products details not updates"
            })
        };
        return res.status(200).json({
            success: true,
            message: "Products details update successfully",
            product: response
        });
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
}


module.exports = { createProduct, updateProductDetails }