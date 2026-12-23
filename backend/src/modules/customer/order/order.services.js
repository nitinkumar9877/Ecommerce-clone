const { randomUUID } = require("node:crypto");
const OrderModel = require("../../../model/orders.model.js");
const { PAYMENT_STATUSES } = require("./order.constants.js");

const createOrderError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const createOrderService = async (paymentMethod, orderData, products, customerId) => {
    const requestedProducts = new Map(
        orderData.products.map(product => [product.productId, product.quantity])
    );

    const orderProducts = products.map(product => {
        const quantity = requestedProducts.get(product._id.toString());
        return {
            product: product._id,
            seller: product.seller._id,
            productName: product.productName,
            quantity,
            pricePerUnit: product.price,
            subtotal: product.price * quantity
        };
    });
    return OrderModel.create({
        user: customerId,
        orderNumber: `ORD-${randomUUID().toUpperCase()}`,
        products: orderProducts,
        shippingAddress: orderData.shippingAddress,
        paymentMethod,
        paymentStatus: PAYMENT_STATUSES.PENDING,
        totalAmount: orderProducts.reduce((total, product) => total + product.subtotal, 0)
    });
};

const getCustomerOrdersService = async (customerId) => {
    return await OrderModel.find({ user: customerId })
        .populate("products.product", "productName price")
        .populate("products.seller", "name email")
        .sort({ createdAt: -1 });
};

const getCustomerOrderByOrderIdService = async (customerId, orderId) => {
    if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
        throw createOrderError("Invalid order ID", 400);
    }

    const order = await OrderModel.findOne({ _id: orderId, user: customerId })
        .populate("products.product", "productName price")
        .populate("products.seller", "name email");
    if (!order) {
        throw createOrderError("Order not found or does not belong to the customer", 404);
    }
    return order;
};

const cancelOrderService = async (customerId, orderId) => {
    if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
        throw createOrderError("Invalid order ID", 400);
    }
    const order = await OrderModel.findOneAndUpdate(
        {
            _id: orderId,
            user: customerId,
            orderStatus: "placed",
            paymentStatus: { $ne: "paid" }
        },
        {
            $set: {
                orderStatus: "cancelled",
                cancelledAt: new Date()
            }
        },
        { new: true, runValidators: true }
    );
    if (order) {
        return order;
    }

    const existingOrder = await OrderModel.findOne({ _id: orderId, user: customerId })
        .select("orderStatus paymentStatus");
    if (!existingOrder) {
        throw createOrderError("Order not found or does not belong to the customer", 404);
    }
    if (existingOrder.paymentStatus === "paid") {
        throw createOrderError("Paid orders cannot be cancelled without refund processing", 409);
    }
    throw createOrderError("Only orders with status 'placed' can be cancelled", 409);
};

const allCancelOrdersService = async (customerId) => {
    return OrderModel.find({ user: customerId, orderStatus: "cancelled" })
        .populate("products.product", "productName price")
        .populate("products.seller", "name email")
        .sort({ createdAt: -1 });
};

module.exports = {
    createOrderService,
    getCustomerOrdersService,
    getCustomerOrderByOrderIdService,
    cancelOrderService,
    allCancelOrdersService
};