const OrderModel = require("../../../model/orders.model.js");

const getAllOrdersService = async (sellerId) => {
    try {
        const orders = await OrderModel.find({ "products.seller": sellerId })
            .populate("products.product", "productName price")
            .populate("products.seller", "name email")
            .sort({ createdAt: -1 });
        return orders;
    } catch (error) {
        throw error;
    }
};

const updateSellerOrderStatusService = async (orderId, sellerId, currentStatus, nextStatus, extraUpdates = {}) => {
    if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
        const error = new Error("Invalid order ID");
        error.statusCode = 400;
        throw error;
    }

    const updatedOrder = await OrderModel.findOneAndUpdate(
        {
            _id: orderId,
            "products.seller": sellerId,
            orderStatus: currentStatus
        },
        { $set: { orderStatus: nextStatus, ...extraUpdates } },
        { new: true, runValidators: true }
    )
        .populate("products.product", "productName price")
        .populate("products.seller", "name email");

    if (updatedOrder) return updatedOrder;

    const sellerOrder = await OrderModel.findOne({ _id: orderId, "products.seller": sellerId })
        .select("orderStatus");
    const error = new Error(sellerOrder
        ? `Only orders with status '${currentStatus}' can move to '${nextStatus}'`
        : "Order not found or does not belong to the seller");
    error.statusCode = sellerOrder ? 409 : 404;
    throw error;
};

const getOrderByIdService = async (orderId, sellerId) => {
    try {
        const order = await OrderModel.findOne({ _id: orderId, "products.seller": sellerId })
            .populate("products.product", "productName price")
            .populate("products.seller", "name email");
        if (!order) {
            throw new Error("Order not found or does not belong to the seller");
        }
        return order;
    } catch (error) {
        throw error;
    }
};

module.exports = {
    getAllOrdersService,
    updateSellerOrderStatusService,
    getOrderByIdService
};