const OrderModel = require("../../../model/orders.model.js");

const getAllOrdersService = async (sellerId) => {
    try {
        const orders = await OrderModel.find({ seller: sellerId })
            .populate("product", "productName price images")
            .populate("seller", "name email")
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
            seller: sellerId,
            orderStatus: currentStatus,
            $or: [
                { paymentMethod: "COD" },
                { paymentStatus: "paid" }
            ]
        },
        { $set: { orderStatus: nextStatus, ...extraUpdates } },
        { new: true, runValidators: true }
    )
        .populate("product", "productName price images")
        .populate("seller", "name email");

    if (updatedOrder) return updatedOrder;

    const sellerOrder = await OrderModel.findOne({ _id: orderId, seller: sellerId })
        .select("orderStatus");
    const error = new Error(sellerOrder
        ? `Only orders with status '${currentStatus}' can move to '${nextStatus}'`
        : "Order not found or does not belong to the seller");
    error.statusCode = sellerOrder ? 409 : 404;
    throw error;
};

const getOrderByIdService = async (orderId, sellerId) => {
    try {
        if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
            const error = new Error("Invalid order ID");
            error.statusCode = 400;
            throw error;
        }

        const order = await OrderModel.findOne({ _id: orderId, seller: sellerId })
            .populate("product", "productName price images")
            .populate("seller", "name email");
        if (!order) {
            const existingOrder = await OrderModel.findById(orderId).select("_id");
            const error = new Error(existingOrder
                ? "Order does not belong to the seller"
                : "Order not found");
            error.statusCode = existingOrder ? 403 : 404;
            throw error;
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