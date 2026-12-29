const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const OrderModel = require("../../../model/orders.model.js");
const ProductModel = require("../../../model/product.model.js");
const UserModel = require("../../../model/user.model.js");
const { PAYMENT_STATUSES } = require("./order.constants.js");
const createOrderError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.isOrderValidationError = true;
    throw error;
};

const rollbackCreatedOrders = async (orders, session) => {
    for (const order of orders) {
        const rolledBackOrder = await OrderModel.findOneAndUpdate(
            {
                _id: order._id,
                paymentStatus: "pending",
                inventoryStatus: { $in: ["RESERVED", "COMMITTED"] },
                orderStatus: { $in: ["pending_payment", "placed"] }
            },
            {
                $set: {
                    inventoryStatus: "RELEASED",
                    orderStatus: "cancelled",
                    paymentStatus: "failed"
                }
            },
            { new: true, session }
        );
        if (rolledBackOrder) {
            await ProductModel.updateOne(
                { _id: order.product },
                { $inc: { stock: order.quantity } },
                { session }
            );
        }
    }
};

const createSingleProductOrder = async (productData, orderData, customerId, paymentMethod) => {
    const session = await mongoose.startSession();
    let createdOrder = null;
    try {
        await session.withTransaction(async () => {
            const product = await ProductModel.findById(
                productData.productId
            ).session(session);
            if (!product) {
                createOrderError("Product not found", 404);
            }
            if (product.isActive !== true) {
                createOrderError("Product is inactive");
            }
            const seller = await UserModel.findById(
                product.seller
            ).session(session);
            if (!seller) {
                createOrderError("Product seller not found", 404);
            }
            if (seller.role !== "seller") {
                createOrderError("Product does not belong to a seller account");
            }
            if (seller.isActive !== true) {
                createOrderError("Seller is inactive");
            }
            if (seller.isApproved !== true) {
                createOrderError("Seller is not approved");
            }
            const updatedProduct = await ProductModel.findOneAndUpdate(
                {
                    _id: product._id,
                    isActive: true,
                    stock: {
                        $gte: productData.quantity
                    }
                },
                {
                    $inc: {
                        stock: -productData.quantity
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedProduct) {
                const latestProduct = await ProductModel.findById(
                    product._id
                ).session(session);

                if (!latestProduct) {
                    createOrderError("Product no longer exists", 404);
                }
                if (latestProduct.isActive !== true) {
                    createOrderError("Product is inactive");
                }
                createOrderError(
                    `Insufficient stock. Available: ${latestProduct.stock}, Requested: ${productData.quantity}`
                );
            }

            // 8. Calculate amount using database price
            const pricePerUnit = product.price;
            const subtotal = pricePerUnit * productData.quantity;

            // 9. Create exactly ONE order document
            const [order] = await OrderModel.create(
                [{
                    user: customerId,
                    orderNumber: `ORD-${randomUUID().toUpperCase()}`,
                    product: product._id,
                    seller: seller._id,
                    productName: product.productName,
                    quantity: productData.quantity,
                    pricePerUnit,
                    subtotal,
                    shippingAddress: orderData.shippingAddress,
                    totalAmount: subtotal,
                    paymentMethod,
                    paymentStatus: PAYMENT_STATUSES.PENDING,
                    orderStatus: paymentMethod === "stripe" ? "pending_payment" : "placed",
                    inventoryStatus: paymentMethod === "stripe" ? "RESERVED" : "COMMITTED"
                }],
                { session }
            );
            createdOrder = order;
        });
        return createdOrder;
    } finally {
        await session.endSession();
    }
};

// Process all products independently
const createOrderService = async (paymentMethod, orderData, customerId) => {
    const eligibleOrders = [];
    const rejectedProducts = [];
    let totalCost = 0;
    const createdOrders = [];
    for (const productData of orderData.products) {
        try {
            const order = await createSingleProductOrder(
                productData,
                orderData,
                customerId,
                paymentMethod
            );
            createdOrders.push(order);
            totalCost += order.totalAmount;
            eligibleOrders.push({
                _id: order._id,
                orderId: order._id,
                orderNumber: order.orderNumber,
                productId: order.product,
                productName: order.productName,
                quantity: order.quantity,
                totalAmount: order.totalAmount,
                orderStatus: order.orderStatus,
                paymentStatus: order.paymentStatus
            });
        } catch (error) {
            if (error.isOrderValidationError) {
                rejectedProducts.push({
                    productId: productData.productId,
                    requestedQuantity: productData.quantity,
                    reason: error.message
                });
                continue;
            }
            if (createdOrders.length > 0) {
                const session = await mongoose.startSession();
                try {
                    await session.withTransaction(async () => {
                        await rollbackCreatedOrders(createdOrders, session);
                    });
                } catch (cleanupError) {
                    throw new AggregateError(
                        [error, cleanupError],
                        "Order creation failed and reserved inventory cleanup was incomplete"
                    );
                } finally {
                    await session.endSession();
                }
            }
            throw error;
        }
    }
    return {
        summary: {
            totalRequested: orderData.products.length,
            totalAccepted: eligibleOrders.length,
            totalRejected: rejectedProducts.length
        },
        eligibleOrders,
        rejectedProducts,
        totalCost
    };
};

// Fetch customer orders
const getCustomerOrdersService = async (customerId) => {
    return OrderModel.find({ user: customerId })
        .populate("product", "productName price images")
        .populate("seller", "name email")
        .sort({ createdAt: -1 });
};

// Fetch one order by MongoDB ObjectId
const getCustomerOrderByOrderIdService = async (customerId, orderId) => {
    if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
        const error = new Error("Invalid order ID");
        error.statusCode = 400;
        throw error;
    }

    const order = await OrderModel.findOne({
        _id: orderId,
        user: customerId
    })
        .populate("product", "productName price images")
        .populate("seller", "name email");

    if (!order) {
        const error = new Error(
            "Order not found or does not belong to the customer"
        );
        error.statusCode = 404;
        throw error;
    }

    return order;
};

const allCancelOrdersService = async (customerId) => {
    return OrderModel.find({
        user: customerId,
        orderStatus: "cancelled"
    })
        .populate("product", "productName price images")
        .populate("seller", "name email")
        .sort({ createdAt: -1 });
};

const cancelOrderService = async (customerId, order) => {
    const session = await mongoose.startSession();
    let cancelledOrder;
    try {
        await session.withTransaction(async () => {
            if (order.orderStatus === "cancelled") {
                const error = new Error(
                    "Order is already cancelled"
                );
                error.statusCode = 409;
                throw error;
            }

            if (order.orderStatus === "out_for_delivery" ||
                order.orderStatus === "delivered" ||
                order.orderStatus === "completed") {
                const error = new Error(
                    "Order cannot be cancelled at this stage"
                );
                error.statusCode = 409;
                throw error;
            };

            let result;
            if (order.paymentMethod === "COD") {
                result = await OrderModel.findOneAndUpdate(
                    {
                        _id: order._id,
                        paymentStatus: { $ne: "paid" }
                    },
                    {
                        $set: {
                            orderStatus: "cancelled",
                            cancelledAt: new Date()
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );
            } else if (order.paymentMethod === "stripe") {
                if (order.paymentStatus === "paid" || order.inventoryStatus === "COMMITTED" ) {

                    // i will implement refund logic here in future
                    const error = new Error(
                        "Paid orders cannot be cancelled"
                    );
                    error.statusCode = 409;
                    throw error;
                }
                result = await OrderModel.findOneAndUpdate(
                    {
                        _id: order._id,
                    },
                    {
                        $set: {
                            orderStatus: "cancelled",
                            cancelledAt: new Date(),
                            inventoryStatus: "RELEASED",
                            paymentStatus: "refunded"
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (result) {
                    await ProductModel.updateOne(
                        { _id: order.product },
                        {
                            $inc: {
                                stock: order.quantity
                            }
                        },
                        { session }
                    );
                }
            }

            if (!result) {
                const error = new Error(
                    "Order could not be cancelled"
                );
                error.statusCode = 409;
                throw error;
            }

            cancelledOrder = result;
        });
        return cancelledOrder;
    } finally {
        await session.endSession();
    }
};

const releaseReservedOrders = async (orders, session) => {
    for (const order of orders) {
        const updatedOrder = await OrderModel.findOneAndUpdate(
            {
                _id: order._id,
                inventoryStatus: "RESERVED",
                paymentStatus: "pending"
            },
            {
                $set: {
                    inventoryStatus: "RELEASED",
                    orderStatus: "cancelled",
                    paymentStatus: "refunded"
                }
            },
            {
                new: true,
                session
            }
        );
        if (updatedOrder) {
            await ProductModel.updateOne(
                { _id: order.product || order.productId },
                {
                    $inc: {
                        stock: order.quantity
                    }
                },
                { session }
            );
        }
    }
};

module.exports = {
    createOrderService,
    getCustomerOrdersService,
    getCustomerOrderByOrderIdService,
    cancelOrderService,
    allCancelOrdersService,
    releaseReservedOrders
};