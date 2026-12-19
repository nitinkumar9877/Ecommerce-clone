const { productImageService,
    productCreateService,
    getAllActiveProductsService,
    updateDetails,
    updateImage,
    deleteImage,
    deleteProductServices,
    fetchSellerActiveProducts,
    checkProductOwnerIsActive
} = require("./products.service.js");

const createProduct = async (req, res) => {
    try {
        const uploadedImages = await productImageService(req.files);
        const newProduct = await productCreateService(req, req.body, uploadedImages);
        res.status(201).json({
            success: true,
            message: "Product created successfully",
            product: newProduct
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: "Error creating product",
            error: error.message
        });
    }
};

const getAllActiveProducts = async (req, res) => {
    try {
        const products = await getAllActiveProductsService();
        res.status(200).json({
            success: true,
            message: "Products fetched successfully",
            products
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching products",
            error: error.message
        });
    }
};

const updateProductContent = async (req, res) => {
    try {
        const productId = req.params.id;
        const updatedProduct = await updateDetails(productId, req.body)
        return res.status(200).json({
            success: true,
            message: "Details updated",
            updatedProduct
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error during update products details",
            error: error.message
        })
    }
}

const updateProductImage = async (req, res) => {
    try {
        const productId = req.params.id;
        const uploadedImages = await productImageService(req.files);
        const deleteImages = await deleteImage(req.product.images);
        if (!deleteImages) {
            throw new Error("Error deleting existing images");
        }
        const updatedProduct = await updateImage(productId, uploadedImages)
        return res.status(200).json({
            success: true,
            message: "Product images updated successfully",
            updatedProduct
        })
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: "Internal server error during update products image",
            error: error.message
        })
    }
}

const deleteProduct = async (req, res) => {
    try {
        const productId = req.params.id;
        const deleteImages = await deleteImage(req.product.images);
        if (!deleteImages) {
            throw new Error("Error deleting existing images");
        };
        await deleteProductServices(productId)
        return res.status(200).json({
            success: true,
            message: "Product delete successfully"
        })
    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "internal server error in deleting project",
            error: error.message
        })
    }
}

const getSellerActiveProducts = async (req, res) => {
    try {
        const products = await fetchSellerActiveProducts(req.params.id);
        return res.status(200).json({
            success: true,
            message: "Seller active products fetch successfully",
            products
        })
    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "internal server error! , Seller active products fail to fetch",
            error: error.message
        })
    }
}

const getProduct = async (req, res) => {
    try {
        const product = req.product;
        if (!product.isActive || !product.seller) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }
        await checkProductOwnerIsActive(product.seller.toString());
        return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            product
        });
    }
    catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode === 404 ? "Product not found." : "Internal server error fetching product.",
            error: error.message
        })
    }
}

module.exports = {
    createProduct,
    getAllActiveProducts,
    updateProductContent,
    updateProductImage,
    deleteProduct,
    getSellerActiveProducts,
    getProduct
};