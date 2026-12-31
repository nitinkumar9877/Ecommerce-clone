const userModel = require('../../model/user.model.js');
const ProductModel = require('../../model/product.model.js');
const WishlistModel = require('../../model/wishlist.model.js')

const IsaddTocardService = async (req, res) => {
    try {
        const userId = req.user._id.toString();
        const productId = req.product._id.toString();
        if (!req.user.isActive || !req.user.isApproved || !req.product.isActive) {
            throw new Error("Customer or product is not active")
        }
        const existingProduct = await WishlistModel.findOne({
            user: userId,
            product: productId
        });
        let message = "Product Add to  wishlist"
        if (existingProduct) {
            await WishlistModel.findByIdAndDelete(existingProduct._id);
            message = "Product removed from wishlist";
            return message;
        }
        await WishlistModel.create({
            user: userId,
            product: productId
        });
        return message;
    } catch (error) {
        throw error
    }
}

const getUserAllWishListProductsService = async (req, res) => {
    try {
        const userId = req.user._id.toString();
        if (!req.user.isActive || !req.user.isApproved) {
            throw new Error("Customer or product is not active")
        }
        let productsId = await WishlistModel.find({ user: userId });
        return productsId;
    } catch (error) {
        throw error
    }
}

const getProducts = async (productsIdArray) => {
    try {
        if (!Array.isArray(productsIdArray) || productsIdArray.length === 0) {
            return [];
        }
        const productIds = productsIdArray
            .map((item) => {
                if (item && typeof item === "object") {
                    if (item.product) {
                        return item.product._id || item.product;
                    }
                    return item._id || null;
                }
                return item;
            })
            .filter(Boolean);
        if (productIds.length === 0) {
            return [];
        }
        const products = await ProductModel.find({
            _id: { $in: productIds },
            isActive: true
        });

        if (products.length === 0) {
            return [];
        }

        const sellerIds = [
            ...new Set(
                products
                    .map((product) => product.seller?._id || product.seller)
                    .filter(Boolean)
                    .map((sellerId) => sellerId.toString())
            )
        ];

        if (sellerIds.length === 0) {
            return [];
        }

        const approvedSellers = await userModel.find({
            _id: { $in: sellerIds },
            role: "seller",
            isActive: true,
            isApproved: true
        }).select("_id");
        const approvedSellerIds = new Set(
            approvedSellers.map((seller) => seller._id.toString())
        );

        const data = products.filter((product) => {
            const sellerId = product.seller?._id || product.seller;
            return sellerId && approvedSellerIds.has(sellerId.toString());
        });
        return data;
    } catch (error) {
        throw error
    }
}

module.exports = { IsaddTocardService, getUserAllWishListProductsService, getProducts }