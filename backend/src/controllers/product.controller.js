const ProductModel = require("../model/product.model");
const WishlistModel = require("../model/wishlist.model");
const { printCatchError } = require("../utils/errors.utils");
const deleteProduct = async (req, res) => {
    const seller = req.user;
    const isSeller = seller.role === "seller";
    const isAdmin = seller.role === "admin";
    if (!isSeller && !isAdmin) {
        return res.status(400).json({
            success: false,
            message: "You are not allow to delete Project"
        });
    };
    const { productId } = req.body;
    if (!productId?.trim()) {
        return res.status(400).json({
            success: false,
            message: "Product ID is required"
        });
    }

    try {
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }
        // delete from imagekit
        await Promise.all(
            product.images.map(async (image) => {
                await imagekitConfig.deleteFile(image.fileId);
            })
        );

        // Assuming you have a Product model and a method to delete a product by ID
        const deletedProduct = await Product.findByIdAndDelete(productId);
        if (!deletedProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting product:", error);
        return res.status(500).json({
            success: false,
            message: "An error occurred while deleting the product"
        });
    }
};

const allProductsBySellerId = async (req, res) => {
    const id = req.params.id;
    if (!id) {
        return res.status(400).json({
            success: false,
            message: "Seller id is required"
        });
    };
    try {
        const products = await ProductModel.find({ seller: id });
        if (products.lenth === 0) {
            return res.status(200).json({
                success: true,
                message: "No product found"
            })
        }
        return res.status(200).json({
            success: true,
            message: "product list",
            productList: products
        })
    }
    catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }

};

const allProductsByCategoryId = async (req, res) => {
    const id = req.params.id;
    if (!id) {
        return res.status(400).json({
            success: false,
            message: "Category id is required"
        });
    };
    try {
        const products = await ProductModel.find({ category: id });
        if (products.lenth === 0) {
            return res.status(200).json({
                success: true,
                message: "No product found"
            })
        }
        return res.status(200).json({
            success: true,
            message: "product list",
            productList: products
        })
    }
    catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }
}

const getProduct = async (req, res) => {
    const id = req.params.id;
    if (!id) {
        return res.status(400).json({
            success: false,
            message: "product id is required"
        });
    };
    try {
        const products = await ProductModel.findById(id);
        if (products.lenth === 0) {
            return res.status(200).json({
                success: true,
                message: "No product found"
            })
        }
        return res.status(200).json({
            success: true,
            message: "product list",
            productList: products
        })
    }
    catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }
}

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
module.exports = { deleteProduct, allProductsBySellerId, allProductsByCategoryId, getProduct };