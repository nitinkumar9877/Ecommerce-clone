const { IsaddTocardService, getUserAllWishListProductsService, getProducts } = require("./wishlist.services");

const IsProductInWish = async (req, res) => {
    try {
        const response = await IsaddTocardService(req, res);
        return res.status(200).json({
            success: true,
            message: response
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error during add product into card",
            error: error.message
        })
    }
}

const getUserAllWishListProducts = async (req, res) => {
    try {
        const productIds = await getUserAllWishListProductsService(req, res);
        console.log("productIds : ",productIds);
        const products = await getProducts(productIds);
        console.log("products : ",products);
        return res.status(200).json({
            success: true,
            message: "Wishlist products fetched successfully",
            products
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error during fetch user wishlist products",
            error: error.message
        })
    }
}

module.exports = { IsProductInWish, getUserAllWishListProducts }