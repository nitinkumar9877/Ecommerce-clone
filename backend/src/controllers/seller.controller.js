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
    const { productName, description, price, stock, images, category } = req.body;
    if(!productName){
        return res.status(400).json({
            success: false,
            message: "Product name is required"
        });
    }
    if(!description){
        return res.status(400).json({
            success: false,
            message: "Product description is required"
        });
    }
    if(!price){
        return res.status(400).json({
            success: false,
            message: "Product price is required"
        });
    }
    if(!stock){
        return res.status(400).json({
            success: false,
            message: "Product stock is required"
        });
    }
    if(!category){
        return res.status(400).json({
            success: false,
            message: "Product category is required"
        });
    }
    if(!images){
        return res.status(400).json({
            success: false,
            message: "Product images is required"
        });
    }
    const data = { productName, description, price, stock, images, category, seller: seller._id };
    try {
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

module.exports = { createProduct }