const {
    getAllOrdersService,
    updateSellerOrderStatusService,
    getOrderByIdService
} = require("./order.services.js");

const respondWithOrderError = (res, error, message) => {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? message : error.message,
        ...(statusCode === 500 && { error: error.message })
    });
};

const getSellerOrders = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await getAllOrdersService(sellerId);
        res.status(200).json({
            success: true,
            message: "Seller orders fetched successfully",
            data: orders
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching seller orders",
            error: error.message
        });
    }
};

const getCancelledOrders = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await getAllOrdersService(sellerId);
        const cancelledOrders = orders.filter(order => order.orderStatus === "cancelled");
        res.status(200).json({
            success: true,
            message: "Seller cancelled orders fetched successfully",
            data: cancelledOrders
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching seller cancelled orders",
            error: error.message
        });
    }
};

const confirmOrder = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orderId = req.params.orderID;
        const order = await updateSellerOrderStatusService(orderId, sellerId, "placed", "confirmed");
        res.status(200).json({
            success: true,
            message: "Order confirmed successfully",
            data: order
        });
    } catch (error) {
        respondWithOrderError(res, error, "Error confirming order");
    }
};

const getOrderById = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orderId = req.params.orderID;
        const order = await getOrderByIdService(orderId, sellerId);
        res.status(200).json({
            success: true,
            message: "Order fetched successfully",
            data: order
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching order",
            error: error.message
        });
    }
};

const getAllCompletedOrders = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await getAllOrdersService(sellerId);
        const completedOrders = orders.filter(order => order.orderStatus === "completed");
        res.status(200).json({
            success: true,
            message: "Seller completed orders fetched successfully",
            data: completedOrders
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching seller completed orders",
            error: error.message
        });
    }
};

const getAllPendingConfirmationOrders = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await getAllOrdersService(sellerId);
        const PendingConfirmationOrders = orders.filter(order => order.orderStatus === "placed");
        return res.status(200).json({
            success: true,
            message: "pending confirmation orders fetched successfully",
            data: PendingConfirmationOrders
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching seller pending confirmation orders",
            error: error.message
        });
    }
}

const completeProcessing = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orderId = req.params.orderID;
        const order = await updateSellerOrderStatusService(orderId, sellerId, "confirmed", "processing");
        res.status(200).json({
            success: true,
            message: "Order processing completed successfully",
            data: order
        });
    } catch (error) {
        respondWithOrderError(res, error, "Error completing order processing");
    }
}

const getCompletedDeliveries = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await getAllOrdersService(sellerId);
        const completedOrders = orders.filter(order => order.orderStatus === "completed");
        return res.status(200).json({
            success: true,
            message: "Completed deliveries fetched successfully",
            data: completedOrders
        });
    } catch (error) {
        return respondWithOrderError(res, error, "Error fetching completed deliveries");
    }
};

const getAllReturnedOrders = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await getAllOrdersService(sellerId);
        const returnedOrders = orders.filter(order => order.orderStatus === "returned");
        res.status(200).json({
            success: true,
            message: "Seller returned orders fetched successfully",
            data: returnedOrders
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching seller returned orders",
            error: error.message
        });
    }
};

module.exports = {
    getSellerOrders,
    getCancelledOrders,
    confirmOrder,
    getOrderById,
    getAllCompletedOrders,
    getAllPendingConfirmationOrders,
    completeProcessing,
    getCompletedDeliveries,
    getAllReturnedOrders
};