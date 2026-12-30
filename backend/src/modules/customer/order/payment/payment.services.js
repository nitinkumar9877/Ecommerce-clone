const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const configData = require("../../../../config/environment.config.js");
const stripe = require("../../../../config/stripe.config.js");
const PaymentModel = require("../../../../model/payment.model.js");
const OrderModel = require("../../../../model/orders.model.js");
const StripeWebhookEventModel = require("../../../../model/stripe-webhook-event.model.js");
const { releaseReservedOrders } = require("../order.services.js");

const toMinorUnits = (amount, currency) => {
    const fractionDigits = new Intl.NumberFormat("en", {
        style: "currency",
        currency: currency.toUpperCase()
    }).resolvedOptions().maximumFractionDigits;
    const minorUnits = Math.round((amount + Number.EPSILON) * (10 ** fractionDigits));
    if (!Number.isSafeInteger(minorUnits)) {
        throw new Error("Payment amount is outside the supported range");
    }
    return minorUnits;
};

const markWebhookEventProcessed = async (event, existingEvent, session) => {
    if (existingEvent) {
        existingEvent.status = "PROCESSED";
        existingEvent.processedAt = new Date();
        await existingEvent.save({ session });
        return;
    }

    await StripeWebhookEventModel.create([{
        stripeEventId: event.id,
        eventType: event.type,
        status: "PROCESSED",
        processedAt: new Date()
    }], { session });
};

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
    let checkoutSession;
    const idempotencyKey = randomUUID();

    try {
        const currency = configData.STRIPE_CURRENCY.toLowerCase();
        const amountInMinorUnits = toMinorUnits(orderData.totalCost, currency);
        if (amountInMinorUnits < 1) {
            throw new Error("Order total must be a positive amount");
        }

        const lineItems = orderData.eligibleOrders.map(order => {
            const unitAmount = toMinorUnits(order.totalAmount / order.quantity, currency);
            if (unitAmount < 1) {
                throw new Error("Product price is below the minimum Stripe amount");
            }
            return {
                price_data: {
                    currency,
                    product_data: { name: order.productName },
                    unit_amount: unitAmount
                },
                quantity: order.quantity
            };
        });
        const lineItemsAmount = lineItems.reduce(
            (total, item) => total + item.price_data.unit_amount * item.quantity,
            0
        );
        if (!Number.isSafeInteger(lineItemsAmount) || lineItemsAmount !== amountInMinorUnits) {
            throw new Error("Order total does not match the Stripe line item total");
        }

        checkoutSession = await stripe.checkout.sessions.create({
            line_items: lineItems,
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
                    idempotencyKey,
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

const handleStripeWebhookService = async (event) => {
    const checkoutSession = event.data.object;
    const checkoutSessionId = checkoutSession.id;
    const paymentIntentId =
        typeof checkoutSession.payment_intent === "string"
            ? checkoutSession.payment_intent
            : checkoutSession.payment_intent?.id;

    console.log("----------------------------------------------------------------------------------------")
    console.log("Payment intent id : ",paymentIntentId);
    console.log("----------------------------------------------------------------------------------------")
    const isSuccessfulPayment = [
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded"
    ].includes(event.type);
    const isFailedPayment = [
        "checkout.session.expired",
        "checkout.session.async_payment_failed"
    ].includes(event.type);

    if (!isSuccessfulPayment && !isFailedPayment) {
        throw new Error(`Unsupported Stripe event: ${event.type}`);
    }
    if (isSuccessfulPayment && checkoutSession.payment_status !== "paid") {
        return { processed: false };
    }

    const databaseSession = await mongoose.startSession();
    try {
        await databaseSession.withTransaction(async () => {
            const existingEvent = await StripeWebhookEventModel.findOne({
                stripeEventId: event.id
            }).session(databaseSession);
            if (existingEvent?.status === "PROCESSED") {
                return;
            }

            const payment = await PaymentModel.findOne({
                checkoutSessionId
            }).session(databaseSession);
            if (!payment) {
                if (isSuccessfulPayment) {
                    throw new Error("Payment record not found for this session");
                }
                await markWebhookEventProcessed(event, existingEvent, databaseSession);
                return;
            }
            const orderIds = payment.order;
            const orders = await OrderModel.find({
                _id: { $in: orderIds },
                user: payment.user
            }).session(databaseSession);
            if (orders.length !== orderIds.length) {
                throw new Error("Could not find every order for this payment");
            }

            if (isSuccessfulPayment) {
                const currency = payment.currency.toLowerCase();
                if (
                    checkoutSession.currency?.toLowerCase() !== currency ||
                    checkoutSession.amount_total !== toMinorUnits(payment.amount, currency)
                ) {
                    throw new Error("Stripe session amount or currency does not match the payment");
                }
                const ordersTotal = orders.reduce((total, order) => total + order.totalAmount, 0);
                if (toMinorUnits(ordersTotal, currency) !== toMinorUnits(payment.amount, currency)) {
                    throw new Error("Payment amount does not match the associated orders");
                }

                if (payment.status !== "SUCCEEDED") {
                    if (payment.status !== "PENDING") {
                        throw new Error(`Cannot fulfill payment in ${payment.status} status`);
                    }
                    const updateResult = await OrderModel.updateMany(
                        {
                            _id: { $in: orderIds },
                            user: payment.user,
                            paymentStatus: "pending",
                            inventoryStatus: "RESERVED"
                        },
                        {
                            $set: {
                                paymentStatus: "paid",
                                orderStatus: "placed",
                                inventoryStatus: "COMMITTED",
                                paidAt: new Date(),
                                paymentIntentId: paymentIntentId
                            }
                        },
                        { session: databaseSession }
                    );
                    if (updateResult.matchedCount !== orderIds.length) {
                        throw new Error("Could not update payment status for every order");
                    }
                    payment.status = "SUCCEEDED";
                    payment.paidAt = new Date();
                    await payment.save({ session: databaseSession });
                }
            } else if (payment.status === "PENDING") {
                const reservedOrders = orders.filter(
                    order => order.paymentStatus === "pending" && order.inventoryStatus === "RESERVED"
                );
                if (reservedOrders.length !== orderIds.length) {
                    throw new Error("Could not release inventory for every unpaid order");
                }
                await releaseReservedOrders(reservedOrders, databaseSession);
                payment.status = "FAILED";
                payment.failureReason = event.type;
                await payment.save({ session: databaseSession });
            }


            await markWebhookEventProcessed(event, existingEvent, databaseSession);
        });
    } catch (error) {
        if (error.code === 11000) {
            const processedEvent = await StripeWebhookEventModel.findOne({
                stripeEventId: event.id,
                status: "PROCESSED"
            });
            if (processedEvent) {
                return { processed: true, duplicate: true };
            }
        }
        throw error;
    } finally {
        await databaseSession.endSession();
    }
    return { processed: true };
};

module.exports = {
    paymentService,
    handleStripeWebhookService
}