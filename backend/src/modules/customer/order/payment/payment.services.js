const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const configData = require("../../../../config/environment.config.js");
const stripe = require("../../../../config/stripe.config.js");
const PaymentModel = require("../../../../model/payment.model.js");
const OrderModel = require("../../../../model/orders.model.js");
const { releaseReservedOrders } = require("../order.services.js");

const releaseOrders = async (orders) => {
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            await releaseReservedOrders(orders, session);
        });
    } finally {
        await session.endSession();
    }
};

const paymentService = async (orderData, customerId) => {
    const orderIds = orderData.eligibleOrders.map(order => order._id);
    const amountInCents = Math.round(orderData.totalCost * 100);
    let checkoutSession;
    const idempotencyKey = randomUUID();

    try {
        if (!Number.isSafeInteger(amountInCents) || amountInCents < 1) {
            throw new Error("Order total must be a positive amount");
        }

        checkoutSession = await stripe.checkout.sessions.create({
            line_items: orderData.eligibleOrders.map(order => ({
                price_data: {
                    currency: configData.STRIPE_CURRENCY.toLowerCase(),
                    product_data: { name: order.productName },
                    unit_amount: Math.round(order.totalAmount * 100 / order.quantity)
                },
                quantity: order.quantity
            })),
            mode: "payment",
            success_url: `${configData.FRONTEND_URL}/order/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${configData.FRONTEND_URL}/order/cancel`,
            metadata: {
                customerId,
                totalCost: String(orderData.totalCost)
            }
        }, {
            idempotencyKey
        });
        const databaseSession = await mongoose.startSession();
        try {
            await databaseSession.withTransaction(async () => {
                const payment = new PaymentModel({
                    order: orderIds,
                    user: customerId,
                    amount: orderData.totalCost,
                    currency: configData.STRIPE_CURRENCY,
                    checkoutSessionId: checkoutSession.id,
                    status: "PENDING"
                });
                await payment.save({ session: databaseSession });

                const updateResult = await OrderModel.updateMany(
                    {
                        _id: { $in: orderIds },
                        user: customerId,
                        paymentStatus: "pending",
                        inventoryStatus: "RESERVED"
                    },
                    {
                        $set: { stripeCheckoutSessionId: checkoutSession.id }
                    },
                    { session: databaseSession }
                );
                if (updateResult.matchedCount !== orderIds.length) {
                    throw new Error("Could not associate checkout with every order");
                }
            });
        } finally {
            await databaseSession.endSession();
        }

        return checkoutSession;
    } catch (error) {
        const cleanupErrors = [];
        if (checkoutSession?.id) {
            try {
                await stripe.checkout.sessions.expire(checkoutSession.id);
            } catch (cleanupError) {
                cleanupErrors.push(cleanupError);
            }
        }
        try {
            await releaseOrders(orderData.eligibleOrders);
        } catch (cleanupError) {
            cleanupErrors.push(cleanupError);
        }
        if (cleanupErrors.length > 0) {
            throw new AggregateError(
                [error, ...cleanupErrors],
                "Checkout failed and cleanup was incomplete"
            );
        }
        throw error;
    }
}

const handleStripeWebhookService = async (session) => {
    const customerId = session.metadata.customerId;
    const totalCost = parseFloat(session.metadata.totalCost);
    const checkoutSessionId = session.id;

    const databaseSession = await mongoose.startSession();
    try {
        await databaseSession.withTransaction(async () => {
            const payment = await PaymentModel.findOneAndUpdate(
                { checkoutSessionId, user: customerId },
                { status: "SUCCEEDED" },
                { new: true, session: databaseSession }
            );
            if (!payment) {
                throw new Error("Payment record not found for this session");
            }
            const orderIds = payment.order;
            const updateResult = await OrderModel.updateMany(
                {
                    _id: { $in: orderIds },
                    user: customerId,
                    paymentStatus: "pending",
                    inventoryStatus: "RESERVED"
                },
                {
                    $set: {
                        paymentStatus: "paid",
                        orderStatus: "placed",
                        inventoryStatus: "COMMITTED",
                        paidAt: new Date()
                    }
                },
                { session: databaseSession }
            );

            if (updateResult.matchedCount !== orderIds.length) {
                throw new Error("Could not update payment status for every order");
            }

            const totalAmountFromOrders = await OrderModel.aggregate([
                { $match: { _id: { $in: orderIds }, user: mongoose.Types.ObjectId(customerId) } },
                { $group: { _id: null, totalAmount: { $sum: "$totalAmount" } } }
            ]);

            if (totalAmountFromOrders.length === 0 || totalAmountFromOrders[0].totalAmount !== totalCost) {
                throw new Error("Total amount mismatch between payment and orders");
            }
        });
    } finally {
        await databaseSession.endSession();
    }
};

module.exports = {
    paymentService,
    handleStripeWebhookService
}