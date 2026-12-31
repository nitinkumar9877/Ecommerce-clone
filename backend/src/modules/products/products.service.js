const userModel = require("../../model/user.model.js");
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

const getAllActiveProductsService = async () => {
    try {
        const products = await ProductModel.find({ isActive: true })
            .populate({
                path: "seller",
                match: { role: "seller", isActive: true, isApproved: true },
                select: "_id"
            })
            .lean();
        return products.filter(product => product.seller);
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
        }, { new: true, runValidators: true });
        return updatedProduct;
    } catch (error) {
        throw error;
    }
}

const deleteImage = async (images) => {
    try {
        for (const image of images) {
            if (!image.fileId) {
                throw new Error("Existing product image is missing its ImageKit fileId");
            }
            try {
                await deleteImageFromImageKit(image.fileId);
            } catch (error) {
                const imageKitError = error.cause?.cause || error.cause || error;
                throw new Error(
                    `Failed to delete existing product image ${image.fileId}: ${imageKitError.message}`,
                    { cause: error }
                );
            }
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
            { new: true, runValidators: true }
        );
        return updatedProduct;
    } catch (error) {
        throw error;
    }
};

const deleteProductServices = async (productId) => {
    try {
        await ProductModel.findByIdAndDelete(productId);
    } catch (error) {
        throw error;
    }
}

const fetchSellerActiveProducts = async (sellerId) => {
    try {
        const products = await ProductModel.find({
            seller: sellerId,
            isActive: true
        }).populate("category", "categoryType");
        return products;
    } catch (error) {
        throw error;
    }
}

const checkProductOwnerIsActive = async (sellerId) => {
    const seller = await userModel.findOne({
        _id: sellerId,
        role: "seller",
        isActive: true,
        isApproved: true
    });
    if (!seller) {
        const error = new Error("Product seller not found or is not active and approved.");
        error.statusCode = 404;
        throw error;
    }
};

module.exports = {
    productImageService,
    productCreateService,
    getAllActiveProductsService,
    isProduct,
    updateDetails,
    updateImage,
    deleteImage,
    deleteProductServices,
    fetchSellerActiveProducts,
    checkProductOwnerIsActive
};