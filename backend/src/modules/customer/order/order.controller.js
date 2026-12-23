const { PAYMENT_METHODS } = require('./order.constants.js');
const OrderModel = require('../../../model/orders.model.js');
const {
    createOrderService,
    getCustomerOrdersService,
    getCustomerOrderByOrderIdService,
    cancelOrderService,
    allCancelOrdersService
} = require('./order.services.js');

const createCodOrder = async (req, res) => {
    try {
        const orderData = req.data;
        const products = req.products;
        const customerId = req.user.id;
        const newOrder = await createOrderService(PAYMENT_METHODS.COD, orderData, products, customerId);
        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            order: newOrder
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error creating order",
            error: error.message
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
        return res.status(500).json({
            success: false,
            message: "Error fetching orders",
            error: error.message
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
            ...(statusCode === 500 && { error: error.message })
        });
    }
};

const cancelOrder = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orderId = req.params.orderId;
        const order = await cancelOrderService(customerId, orderId);
        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order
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
        return res.status(500).json({
            success: false,
            message: "Error fetching cancelled orders",
            error: error.message
        });
    }
};

const allCompletedOrders = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orders = await OrderModel.find({ user: customerId, orderStatus: "completed" })
            .populate("products.product", "productName price")
            .populate("products.seller", "name email")
            .sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            message: "Completed orders fetched successfully",
            orders
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching completed orders",
            error: error.message
        });
    }
};

module.exports = { createCodOrder, getCustomerOrders, getCustomerOrderByOrderId, cancelOrder, allCancelOrders, allCompletedOrders };