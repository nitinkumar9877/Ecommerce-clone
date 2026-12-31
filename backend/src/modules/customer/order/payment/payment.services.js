const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const crypto = require("node:crypto");
const configData = require("../../../../config/environment.config.js");
const stripe = require("../../../../config/stripe.config.js");
const PaymentModel = require("../../../../model/payment.model.js");
const OrderModel = require("../../../../model/orders.model.js");
const StripeWebhookEventModel = require("../../../../model/stripe-webhook-event.model.js");
const { releaseReservedOrders } = require("../order.services.js");
const { toMinorUnits } = require("../../../../utils/currency.utils.js");
const { handleStripeRefundWebhookService } = require("./refund.services.js");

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

const preserveReconciliationState = (target, source) => {
    if (source?.reconciliationRequired) {
        target.reconciliationRequired = true;
        target.reconciliationReason =
            source.reconciliationReason || "Checkout outcome requires reconciliation";
    }
    return target;
};

const paymentService = async (orderData, customerId, applicationIdempotencyKey) => {
    const orderIds = orderData.eligibleOrders.map(order => order._id);
    let checkoutSession;
    const idempotencyKey = applicationIdempotencyKey
        ? `checkout-${crypto.createHash("sha256").update(applicationIdempotencyKey).digest("hex")}`
        : randomUUID();
    let paymentRecord;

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

        const existingPayment = await PaymentModel.findOne({ idempotencyKey });
        if (existingPayment) {
            paymentRecord = existingPayment;
            if (
                ["PENDING", "SUCCEEDED"].includes(existingPayment.status) &&
                existingPayment.checkoutSessionId
            ) {
                try {
                    return await stripe.checkout.sessions.retrieve(existingPayment.checkoutSessionId);
                } catch (error) {
                    error.reconciliationRequired = true;
                    error.reconciliationReason = "Existing Stripe Checkout session could not be retrieved";
                    throw error;
                }
            }
            if (!["FAILED", "CREATED"].includes(existingPayment.status)) {
                const conflict = new Error("Payment attempt is already in progress or completed");
                conflict.statusCode = 409;
                conflict.reconciliationRequired = true;
                conflict.reconciliationReason =
                    "Payment attempt has no retrievable Checkout session; reconcile before releasing inventory";
                throw conflict;
            }
        }

        const paymentId = existingPayment?._id || new mongoose.Types.ObjectId();
        const checkoutParameters = {
            line_items: lineItems,
            mode: "payment",
            success_url: `${configData.FRONTEND_URL}/order/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${configData.FRONTEND_URL}/order/cancel`,
            metadata: {
                customerId: String(customerId),
                totalCost: String(orderData.totalCost),
                paymentId: paymentId.toString()
            }
        };
        if (existingPayment) {
            paymentRecord = await PaymentModel.findOneAndUpdate(
                { _id: paymentId, status: { $in: ["FAILED", "CREATED"] } },
                {
                    $set: {
                        order: orderIds,
                        user: customerId,
                        amount: orderData.totalCost,
                        currency,
                        status: "CREATED",
                        failureReason: null,
                        checkoutParameters
                    },
                    $unset: {
                        checkoutSessionId: 1,
                        paymentIntentId: 1
                    },
                    $inc: { attemptNumber: 1 }
                },
                { new: true, runValidators: true }
            );
            if (!paymentRecord) {
                const conflict = new Error("Payment attempt changed while being retried");
                conflict.statusCode = 409;
                throw conflict;
            }
        } else {
            paymentRecord = await PaymentModel.create({
                _id: paymentId,
                order: orderIds,
                user: customerId,
                amount: orderData.totalCost,
                currency,
                idempotencyKey,
                checkoutParameters,
                status: "CREATED"
            });
        }

        try {
            checkoutSession = await stripe.checkout.sessions.create(
                checkoutParameters,
                { idempotencyKey }
            );
        } catch (stripeError) {
            const uncertainErrorNames = new Set([
                "StripeConnectionError",
                "StripeAPIError",
                "StripeRateLimitError"
            ]);
            if (uncertainErrorNames.has(stripeError.name) ||
                stripeError.type === "api_connection_error") {
                stripeError.reconciliationRequired = true;
                stripeError.reconciliationReason =
                    "Stripe Checkout outcome is uncertain after a network or API failure";
                await PaymentModel.updateOne(
                    { _id: paymentRecord._id, status: "CREATED" },
                    { $set: { failureReason: stripeError.reconciliationReason } }
                );
            } else {
                await PaymentModel.updateOne(
                    { _id: paymentRecord._id, status: "CREATED" },
                    { $set: { status: "FAILED", failureReason: "Stripe rejected Checkout creation" } }
                );
            }
            throw stripeError;
        }
        const databaseSession = await mongoose.startSession();
        try {
            await databaseSession.withTransaction(async () => {
                const currentPayment = await PaymentModel.findById(paymentRecord._id)
                    .session(databaseSession);
                if (!currentPayment) {
                    throw new Error("Payment attempt disappeared before Checkout association");
                }
                currentPayment.checkoutSessionId = checkoutSession.id;
                currentPayment.status = currentPayment.status === "SUCCEEDED"
                    ? "SUCCEEDED"
                    : "PENDING";
                currentPayment.failureReason = null;
                await currentPayment.save({ session: databaseSession });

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
        } catch (databaseError) {
            databaseError.reconciliationRequired = true;
            databaseError.reconciliationReason =
                "Stripe Checkout may exist but its database persistence did not complete";
            throw databaseError;
        } finally {
            await databaseSession.endSession();
        }

        return checkoutSession;
    } catch (error) {
        if (error.reconciliationRequired) {
            throw error;
        }
        const cleanupErrors = [];
        if (paymentRecord?._id) {
            try {
                await PaymentModel.updateOne(
                    { _id: paymentRecord._id, status: "CREATED" },
                    { $set: { status: "FAILED", failureReason: error.message } }
                );
            } catch (cleanupError) {
                cleanupErrors.push(cleanupError);
            }
        }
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
            const aggregateError = new AggregateError(
                [error, ...cleanupErrors],
                "Checkout failed and cleanup was incomplete"
            );
            throw preserveReconciliationState(aggregateError, error);
        }
        throw error;
    }
}

const handleStripeWebhookService = async (event) => {
    if ([
        "refund.created",
        "refund.updated",
        "charge.refunded"
    ].includes(event.type)) {
        return handleStripeRefundWebhookService(event);
    }

    const checkoutSession = event.data.object;
    const checkoutSessionId = checkoutSession.id;
    const paymentIntentId =
        typeof checkoutSession.payment_intent === "string"
            ? checkoutSession.payment_intent
            : checkoutSession.payment_intent?.id;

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

            const paymentQuery = checkoutSession.metadata?.paymentId
                ? {
                    $or: [
                        { checkoutSessionId },
                        { _id: checkoutSession.metadata.paymentId }
                    ]
                }
                : { checkoutSessionId };
            const payment = await PaymentModel.findOne(paymentQuery).session(databaseSession);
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
                    if (!["CREATED", "PENDING"].includes(payment.status)) {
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
                                paymentIntentId,
                                stripeCheckoutSessionId: checkoutSessionId
                            }
                        },
                        { session: databaseSession }
                    );
                    if (updateResult.matchedCount !== orderIds.length) {
                        throw new Error("Could not update payment status for every order");
                    }
                    payment.status = "SUCCEEDED";
                    payment.paymentIntentId = paymentIntentId || payment.paymentIntentId;
                    payment.paidAt = new Date();
                    await payment.save({ session: databaseSession });
                }
            } else if (["CREATED", "PENDING"].includes(payment.status)) {
                const reservedOrders = orders.filter(
                    order => order.paymentStatus === "pending" && order.inventoryStatus === "RESERVED"
                );
                if (reservedOrders.length !== orderIds.length) {
                    throw new Error("Could not release inventory for every unpaid order");
                }
                await releaseReservedOrders(reservedOrders, databaseSession);
                payment.status = "FAILED";
                payment.checkoutSessionId = checkoutSessionId;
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

const reconcileCheckoutService = async (paymentId) => {
    if (!mongoose.Types.ObjectId.isValid(paymentId)) {
        const error = new Error("Invalid payment ID");
        error.statusCode = 400;
        throw error;
    }
    const payment = await PaymentModel.findById(paymentId);
    if (!payment) {
        const error = new Error("Payment record not found");
        error.statusCode = 404;
        throw error;
    }
    if (["SUCCEEDED", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(payment.status)) {
        return { success: true, payment };
    }

    let checkoutSession;
    if (payment.checkoutSessionId) {
        checkoutSession = await stripe.checkout.sessions.retrieve(payment.checkoutSessionId);
    } else if (payment.checkoutParameters) {
        checkoutSession = await stripe.checkout.sessions.create(
            payment.checkoutParameters,
            { idempotencyKey: payment.idempotencyKey }
        );
    } else {
        throw new Error("Payment has no persisted Checkout recovery parameters");
    }

    if (checkoutSession.status === "complete" && checkoutSession.payment_status === "paid") {
        await handleStripeWebhookService({
            id: `reconcile_${checkoutSession.id}_completed`,
            type: "checkout.session.completed",
            data: { object: checkoutSession }
        });
    } else if (checkoutSession.status === "expired") {
        await handleStripeWebhookService({
            id: `reconcile_${checkoutSession.id}_expired`,
            type: "checkout.session.expired",
            data: { object: checkoutSession }
        });
    } else {
        const databaseSession = await mongoose.startSession();
        try {
            await databaseSession.withTransaction(async () => {
                const currentPayment = await PaymentModel.findById(payment._id)
                    .session(databaseSession);
                if (!currentPayment) throw new Error("Payment record disappeared during reconciliation");
                if (currentPayment.status === "CREATED") currentPayment.status = "PENDING";
                currentPayment.checkoutSessionId = checkoutSession.id;
                await currentPayment.save({ session: databaseSession });
                const orderUpdate = await OrderModel.updateMany(
                    {
                        _id: { $in: currentPayment.order },
                        user: currentPayment.user,
                        paymentStatus: "pending",
                        inventoryStatus: "RESERVED"
                    },
                    { $set: { stripeCheckoutSessionId: checkoutSession.id } },
                    { session: databaseSession }
                );
                if (orderUpdate.matchedCount !== currentPayment.order.length) {
                    throw new Error("Could not reconcile every order for Checkout");
                }
            });
        } finally {
            await databaseSession.endSession();
        }
    }

    return {
        success: true,
        payment: await PaymentModel.findById(payment._id),
        checkoutSession
    };
};

module.exports = {
    paymentService,
    handleStripeWebhookService,
    reconcileCheckoutService,
    preserveReconciliationState
}