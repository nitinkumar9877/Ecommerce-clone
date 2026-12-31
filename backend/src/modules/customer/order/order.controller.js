const { PAYMENT_METHODS } = require('./order.constants.js');
const OrderModel = require('../../../model/orders.model.js');
const {
    createOrderService,
    getCustomerOrdersService,
    getCustomerOrderByOrderIdService,
    cancelOrderService,
    allCancelOrdersService,
    releaseReservedOrders
} = require('./order.services.js');

const { refundService } = require("./payment/refund.services.js")
const {
    beginIdempotentRequest,
    completeIdempotentRequest,
    failIdempotentRequest,
    reconcileIdempotentRequest
} = require("../../../utils/idempotency.utils.js");
const logger = require("../../../utils/logger.js");

const createCodOrder = async (req, res) => {
    try {
        const orderData = req.data;
        const customerId = req.user.id;
        const idempotency = await beginIdempotentRequest({
            req,
            customerId,
            operation: "create-cod-order",
            payload: orderData
        });
        if (idempotency.duplicate) {
            return res.status(200).json({
                ...idempotency.response,
                duplicate: true
            });
        }
        req.idempotencyRecord = idempotency.record;
        const result = await createOrderService(
            PAYMENT_METHODS.COD,
            orderData,
            customerId
        );
        const hasAcceptedOrders = result.eligibleOrders.length > 0;
        const response = {
            success: hasAcceptedOrders,
            message: hasAcceptedOrders
                ? "Eligible products have been ordered successfully"
                : "No products were eligible for ordering",
            ...result,
            order: hasAcceptedOrders ? result.eligibleOrders[0] : null
        };
        await completeIdempotentRequest(idempotency.record, response);
        return res.status(hasAcceptedOrders ? 201 : 422).json(response);
    } catch (error) {
        if (req.idempotencyRecord) {
            await failIdempotentRequest(req.idempotencyRecord);
        }
        logger.error("COD order creation failed", { error: error.message });
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500
                ? "Error creating orders"
                : error.message,
            ...(error.code && { code: error.code })
        });
    }
};

const getCustomerOrders = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orders = await getCustomerOrdersService(customerId);
        return res.status(200).json({
            success: true,
            message: "Orders fetched successfully",
            orders
        });
    } catch (error) {
        logger.error("Customer order retrieval failed", { error: error.message });
        return res.status(500).json({
            success: false,
            message: "Error fetching orders"
        });
    }
};

const getCustomerOrderByOrderId = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orderId = req.params.orderId;
        const order = await getCustomerOrderByOrderIdService(customerId, orderId);
        return res.status(200).json({
            success: true,
            message: "Order fetched successfully",
            order
        });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500 ? "Error fetching order" : error.message,
        });
    }
};

const cancelOrder = async (req, res) => {
    try {
        const customer = req.user;
        const order = req.order;
        let cancelledOrder = null;
        let refundResult = null;
        if (order.paymentMethod === "COD") {
            cancelledOrder = await cancelOrderService(order);
        } else if (order.paymentMethod === "stripe") {
            refundResult = await refundService(customer, order, { cancelOrder: true });
            cancelledOrder = refundResult.order;
        } else {
            const error = new Error("Order payment method cannot be cancelled");
            error.statusCode = 409;
            throw error;
        }
        return res.status(refundResult?.pending ? 202 : 200).json({
            success: true,
            message: refundResult?.message || "Order cancelled successfully",
            cancelledOrder,
            ...(refundResult && { refund: refundResult.refund })
        });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500 ? "Error cancelling order" : error.message,
            ...(statusCode === 500 && { error: error.message })
        });
    }
};

const allCancelOrders = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orders = await allCancelOrdersService(customerId);
        return res.status(200).json({
            success: true,
            message: "Cancelled orders fetched successfully",
            orders
        });
    } catch (error) {
        logger.error("Cancelled order retrieval failed", { error: error.message });
        return res.status(500).json({
            success: false,
            message: "Error fetching cancelled orders"
        });
    }
};

const allCompletedOrders = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orders = await OrderModel.find({ user: customerId, orderStatus: "completed" })
            .populate("product", "productName price images")
            .populate("seller", "name email")
            .sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            message: "Completed orders fetched successfully",
            orders
        });
    } catch (error) {
        logger.error("Completed order retrieval failed", { error: error.message });
        return res.status(500).json({
            success: false,
            message: "Error fetching completed orders"
        });
    }
};

module.exports = { createCodOrder, getCustomerOrders, getCustomerOrderByOrderId, cancelOrder, allCancelOrders, allCompletedOrders };