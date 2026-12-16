const { productImageService,
    productCreateService,
    getAllActiveProductsService,
    updateDetails,
    updateImage,
    deleteImage,
    deleteProductServices,
    fetchSellerActiveProducts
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
            success: true,
            message: "internal server error in deleting project",
            error: error.message
        })
    }
}

const getSellerActiveProducts = async (req, res) => {
    try {
        await fetchSellerActiveProducts(req.params.id);
        return res.status(200).json({
            success: true,
            message: "Seller active products fetch successfully"
        })
    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "internal server error! , Seller active products fail to fetch",
            error: error.message
        })
    }
}

// const allProductsBySellerId = async (req, res) => {
//     const id = req.params.id;
//     if (!id) {
//         return res.status(400).json({
//             success: false,
//             message: "Seller id is required"
//         });
//     };
//     try {
//         const products = await ProductModel.find({ seller: id });
//         if (products.lenth === 0) {
//             return res.status(200).json({
//                 success: true,
//                 message: "No product found"
//             })
//         }
//         return res.status(200).json({
//             success: true,
//             message: "product list",
//             productList: products
//         })
//     }
//     catch (error) {
//         printCatchError(error);
//         return res.status(500).json({
//             success: false,
//             message: 'internal server error',
//             error: error.message
//         });
//     }

// };

// const allProductsByCategoryId = async (req, res) => {
//     const id = req.params.id;
//     if (!id) {
//         return res.status(400).json({
//             success: false,
//             message: "Category id is required"
//         });
//     };
//     try {
//         const products = await ProductModel.find({ category: id });
//         if (products.lenth === 0) {
//             return res.status(200).json({
//                 success: true,
//                 message: "No product found"
//             })
//         }
//         return res.status(200).json({
//             success: true,
//             message: "product list",
//             productList: products
//         })
//     }
//     catch (error) {
//         printCatchError(error);
//         return res.status(500).json({
//             success: false,
//             message: 'internal server error',
//             error: error.message
//         });
//     }
// }

// const getProduct = async (req, res) => {
//     const id = req.params.id;
//     if (!id) {
//         return res.status(400).json({
//             success: false,
//             message: "product id is required"
//         });
//     };
//     try {
//         const products = await ProductModel.findById(id);
//         if (products.lenth === 0) {
//             return res.status(200).json({
//                 success: true,
//                 message: "No product found"
//             })
//         }
//         return res.status(200).json({
//             success: true,
//             message: "product list",
//             productList: products
//         })
//     }
//     catch (error) {
//         printCatchError(error);
//         return res.status(500).json({
//             success: false,
//             message: 'internal server error',
//             error: error.message
//         });
//     }
// }

// const addWishlistByBuyer = async (req, res) => {
//     const user = req.user;
//     if (user.role !== "customer") {
//         return res.status(403).json({
//             success: false,
//             message: "Only users can allow to add the product in wishlist"
//         });
//     };
//     const userId = user._id;
//     const productId = req.params.id;
//     try {
//         const product = req.findById(productId);
//         if (!product){
//             return res.status(400).json({
//                 success:false,
//                 message:"Product not found"
//             });
//         }
//         try{
//             const wishlistHaveAlreadyProduct = await WishlistModel.find({product:productId, user: userId})
//         }
//             const response = await WishlistModel()
//     }
// }

module.exports = {
    createProduct,
    getAllActiveProducts,
    updateProductContent,
    updateProductImage,
    deleteProduct,
    getSellerActiveProducts
};