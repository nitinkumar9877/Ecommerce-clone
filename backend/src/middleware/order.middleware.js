const mongoose = require("mongoose");
const OrderModel = require("../model/orders.model.js");
const ProductModel = require("../model/product.model.js");
const { createCodOrderSchema } = require("../modules/customer/order/order.validation.js");
const orderValidation = (req, res, next) => {
    const result = createCodOrderSchema.safeParse(req.body);
    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid order data",
            errors: result.error.issues
        });
    }
    req.data = result.data;
    next();
};

const fetchProductsUsingIds = async (req, res, next) => {
    const productIds = req.data.products.map(product => product.productId);
    try {
        const products = await ProductModel.find({ _id: { $in: productIds } })
            .select("productName price stock seller isActive")
            .populate("seller", "role isActive isApproved");
        if (products.length !== productIds.length) {
            return res.status(404).json({
                success: false,
                message: "One or more products not found"
            });
        }
        const insufficientStock = req.data.products
            .map(requestedProduct => {
                const product = products.find(item =>
                    item._id.toString() === requestedProduct.productId
                );
                return product && requestedProduct.quantity > product.stock
                    ? { productId: product._id, available: product.stock, requested: requestedProduct.quantity }
                    : null;
            })
            .filter(Boolean);
        if (insufficientStock.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Insufficient stock for one or more products",
                insufficientStock
            });
        }
        req.products = products;
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching products",
            error: error.message
        });
    }
};

const checkSellersActiveUsingProducts = (req, res, next) => {
    const unavailableProducts = req.products.filter(product => !product.isActive);
    if (unavailableProducts.length > 0) {
        return res.status(400).json({
            success: false,
            message: "One or more products are unavailable",
            productIds: unavailableProducts.map(product => product._id)
        });
    }

    const inactiveSellers = req.products.filter(product =>
        !product.seller ||
        product.seller.role !== "seller" ||
        !product.seller.isActive ||
        !product.seller.isApproved
    );
    if (inactiveSellers.length > 0) {
        return res.status(400).json({
            success: false,
            message: "One or more sellers are inactive",
            inactiveSellers: inactiveSellers.map(product => product.seller?._id || product.seller)
        });
    }
    next();
};

const fetchOrder = async (req, res, next) => {
    const orderId = req.params.orderId || req.body.orderId || req.query.orderId || req.data?.orderId;
    if (!orderId) {
        return res.status(400).json({
            success: false,
            message: "Order ID is required"
        });
    }
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid order ID"
        });
    }
    try {
        const order = await OrderModel.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }
        req.order = order;
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching order",
            error: error.message
        });
    }
}

const checkOrderOwnership = (req, res, next) => {
    const customerId = req.user?._id || req.user?.id;
    if (!customerId) {
        return res.status(401).json({
            success: false,
            message: "Customer authentication is required"
        });
    }

    const orderOwnerId = req.order?.user?._id || req.order?.user;
    if (!orderOwnerId) {
        return res.status(404).json({
            success: false,
            message: "Order not found"
        });
    }

    if (customerId.toString() !== orderOwnerId.toString()) {
        return res.status(403).json({
            success: false,
            message: "You are not the owner of this order"
        });
    }
    next();
};

module.exports = {
    orderValidation,
    fetchProductsUsingIds,
    checkSellersActiveUsingProducts,
    fetchOrder,
    checkOrderOwnership
};