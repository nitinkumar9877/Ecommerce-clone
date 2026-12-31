const userModel = require("../../model/user.model.js")
const ProductModel = require("../../model/product.model.js")
const findSeller = async (sellerId) => {
    const seller = await userModel.findById(sellerId);
    if (!seller || seller.role !== "seller") {
        throw new Error("Fail to fetch seller Account");
    }
    return seller;
}

const getAllProductsService = async (sellerId) => {
    try {
        const products = await ProductModel.find({ seller: sellerId })
        return products;
    } catch (error) {
        throw error;
    }
}

const toggalProductActivation = async (sellerId, productId) => {
    try {
        let product = await ProductModel.findById(productId);
        if (!product) {
            const error = new Error("Product not found");
            error.statusCode = 404;
            throw error;
        }
        const active = product.isActive;
        if (product.seller.toString() !== sellerId) {
            throw new Error("Only owner can allow to active or deactive the product");
        }
        product = await ProductModel.findByIdAndUpdate(productId, { isActive: !active }, { new: true });
        return product;
    } catch (error) {
        throw error;
    }
}

module.exports = { findSeller, getAllProductsService, toggalProductActivation }