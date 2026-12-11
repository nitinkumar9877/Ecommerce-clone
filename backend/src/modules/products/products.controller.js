const { productImageService,
    productCreateService,
    getALLProductsService,
    updateDetails,
    updateImage,
    deleteImage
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
        res.status(500).json({
            success: false,
            message: "Error creating product",
            error: error.message
        });
    }
};

const getAllProducts = async (req, res) => {
    try {
        const products = await getALLProductsService();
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
        return res.status(201).json({
            success: false,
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
        const deleteImages = await deleteImage(req);
        if(!deleteImages){
            throw new Error("Error deleting existing images");
        }
        const updatedProduct = await updateImage(productId, uploadedImages)
        return res.status(201).json({
            success: false,
            message: "Details updated",
            updatedProduct
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error during update products image",
            error: error.message
        })
    }
}

module.exports = {
    createProduct,
    getAllProducts,
    updateProductContent,
    updateProductImage
};