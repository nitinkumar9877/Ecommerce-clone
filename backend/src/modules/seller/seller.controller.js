const {
    findSeller,
    getAllProductsService,
    toggalProductActivation } = require("./seller.services.js")

const getSellerById = async (req, res) => {
    try {
        if (!req.params.id) {
            throw new Error("Seller id is require");
        }
        const seller = await findSeller(req.params.id)
        return res.status(200).json({
            success: true,
            message: "Seller account fetch successfull",
            seller
        })
    } catch (error) {
        return res.status(
            error.message === "Seller id is require" ? 400 : error.message === "Fail to fetch seller Account" ? 404 : 500
        ).json({
            success: false,
            message: "Fail to fetch Seller accounts",
            error: error.message
        })
    }
}

const getApprovedSeller = async (req, res) => {
    try {

        if (!req.params.id) {
            throw new Error("Seller id is require");
        }
        const seller = await findSeller(req.params.id)
        if (!seller.isApproved || !seller.isActive) {
            throw new Error("fail to fetch seller details...!")
        }
        return res.status(200).json({
            success: true,
            message: "Seller account fetch successfull",
            seller
        })
    } catch (error) {
        return res.status(
            error.message === "Seller id is require" ? 400 : error.message === "Fail to fetch seller Account" || error.message === "fail to fetch seller details...!" ? 404 : 500
        ).json({
            success: false,
            message: "Fail to fetch Seller accounts",
            error: error.message
        })

    }
}

const getAllProducts = async (req, res) => {
    try {
        let products
        products = await getAllProductsService(req.user._id.toString());
        return res.status(200).json({
            success: true,
            message: "Product fetch successfully",
            products: products
        })
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Fail to fetch Seller all products",
            error: error.message
        })
    }
}

const getActiveProducts = async (req, res) => {
    try {
        if (req.user.role !== "seller") {
            throw new Error("Seller not found");
        }
        let products
        products = await getAllProductsService(req.user._id.toString());
        products = products.filter((obj) => obj.isActive === true)
        return res.status(200).json({
            success: true,
            message: "Product fetch successfully",
            products: products
        })
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Fail to fetch Seller active products",
            error: error.message
        })
    }
}

const isactiveProducts = async (req, res) => {
    try {
        const sellerId = req.user._id.toString();
        const productId = req.params.id.toString();
        const response = await toggalProductActivation(sellerId, productId);
        return res.status(200).json({
            success: true,
            messge: "Status toggal successfully",
            response
        })
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode ? error.message : "Internal server error",
            error: error.message
        })
    }
}

module.exports = {
    getSellerById,
    getApprovedSeller,
    getAllProducts,
    getActiveProducts,
    isactiveProducts
}