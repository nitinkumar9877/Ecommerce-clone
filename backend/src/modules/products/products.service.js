const ProductModel = require("../../model/product.model.js");
const { uploadImageToImageKit, deleteImageFromImageKit } = require("../../utils/imagekit.utils.js");
const productImageUpload = async (file) => {
    if (!file) {
        const error = new Error("Product image is required");
        error.statusCode = 400;
        throw error;
    }

    return await uploadImageToImageKit(file.buffer, file.originalname, "/products");
};

const productImageService = async (files) => {
    try {

        const uploadedImages = [];
        for (const file of files) {
            const { url, fileId } = await productImageUpload(file);
            uploadedImages.push({ url, fileId });
        }
        return uploadedImages;
    } catch (error) {
        throw error;
    }
};

const productCreateService = async (req, productData, uploadedImages) => {
    try {
        const { productName, description, price, stock, category } = productData;
        const user = req.user;
        const newProduct = await ProductModel.create({
            productName,
            description,
            price,
            stock,
            category,
            images: uploadedImages,
            seller: user._id, // Assuming the seller is the logged-in user
        });
        return newProduct;
    } catch (error) {
        throw error;
    }
};

const getALLProductsService = async () => {
    try {
        const products = await ProductModel.find();
        return products;
    } catch (error) {
        throw error;
    }
};

const isProduct = async (productId) => {
    const product = await ProductModel.findById(productId);
    return product;
}

const updateDetails = async (productId, productData) => {
    try {
        const { productName, description, price, stock, category } = productData;
        const updatedProduct = await ProductModel.findByIdAndUpdate(productId, {
            productName,
            description,
            price,
            stock,
            category
        }, { new: true });
        return updatedProduct;
    } catch (error) {
        throw error;
    }
}

const deleteImage = async (req) => {
    try {
        const product = req.product;
        const images = product.images;
        for (const image of images) {
            await deleteImageFromImageKit(image.fileId);
        }
        return true;
    } catch (error) {
        throw error;
    };
};

const updateImage = async (productId, images) => {
    try {
        const updatedProduct = await ProductModel.findByIdAndUpdate(productId,
            { images: images },
            { new: true }
        );
        return updatedProduct;
    } catch (error) {
        throw error;
    }
};

module.exports = {
    productImageService,
    productCreateService,
    getALLProductsService,
    isProduct,
    updateDetails,
    updateImage,
    deleteImage
};