const {
    getAllOrdersService,
    updateSellerOrderStatusService,
    getOrderByIdService,
    collectCodPaymentService,
    transitionSellerOrderStatusService
} = require("./order.services.js");
const logger = require("../../../utils/logger.js");

const respondWithOrderError = (res, error, message) => {
    const statusCode = error.statusCode || 500;
    if (statusCode === 500) {
        logger.error(message, { error: error.message });
    }
    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? message : error.message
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
        return respondWithOrderError(res, error, "Error fetching seller orders");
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
        return respondWithOrderError(res, error, "Error fetching seller cancelled orders");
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
        respondWithOrderError(res, error, "Error fetching order");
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
        return respondWithOrderError(res, error, "Error fetching seller completed orders");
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
        return respondWithOrderError(res, error, "Error fetching seller pending confirmation orders");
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

const transitionOrderStatus = async (req, res) => {
    try {
        const order = await transitionSellerOrderStatusService(
            req.params.orderID,
            req.user._id,
            req.body?.status
        );
        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            data: order
        });
    } catch (error) {
        return respondWithOrderError(res, error, "Error updating order status");
    }
};

const collectCodPayment = async (req, res) => {
    try {
        const order = await collectCodPaymentService(req.params.orderID, req.user._id);
        return res.status(200).json({
            success: true,
            message: "COD payment collected successfully",
            data: order
        });
    } catch (error) {
        return respondWithOrderError(res, error, "Error collecting COD payment");
    }
};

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
        return respondWithOrderError(res, error, "Error fetching seller returned orders");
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
    getAllReturnedOrders,
    transitionOrderStatus,
    collectCodPayment
};