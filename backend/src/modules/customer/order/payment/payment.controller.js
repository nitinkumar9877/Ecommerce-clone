const { PAYMENT_METHODS } = require("../order.constants.js");
const { createOrderService } = require("../order.services");
const { paymentService, handleStripeWebhookService } = require("./payment.services.js");
const stripe = require("../../../../config/stripe.config.js");
const configData = require("../../../../config/environment.config.js");
const logger = require("../../../../utils/logger.js");
const PaymentModel = require("../../../../model/payment.model.js");
const OrderModel = require("../../../../model/orders.model.js");
const {
    beginIdempotentRequest,
    completeIdempotentRequest,
    failIdempotentRequest,
    reconcileIdempotentRequest
} = require("../../../../utils/idempotency.utils.js");

const createStripeOrder = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orderData = req.data;
        const idempotency = await beginIdempotentRequest({
            req,
            customerId,
            operation: "create-stripe-checkout",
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
            PAYMENT_METHODS.STRIPE,
            orderData,
            customerId
        );
        const hasAcceptedOrders = result.eligibleOrders.length > 0;
        const payment = hasAcceptedOrders
            ? await paymentService(result, customerId, idempotency.requestKey)
            : null;
        const response = {
            success: hasAcceptedOrders,
            message: hasAcceptedOrders
                ? "Eligible products have been ordered successfully"
                : "No products were eligible for ordering",
            ...result,
            order: hasAcceptedOrders ? result.eligibleOrders[0] : null,
            payment
        };
        await completeIdempotentRequest(idempotency.record, response);
        return res.status(hasAcceptedOrders ? 201 : 422).json(response);
    } catch (error) {
        if (req.idempotencyRecord) {
            if (error.reconciliationRequired) {
                await reconcileIdempotentRequest(
                    req.idempotencyRecord,
                    error.reconciliationReason || "Checkout outcome requires reconciliation"
                );
            } else {
                await failIdempotentRequest(req.idempotencyRecord);
            }
        }
        logger.error("Stripe order creation failed", { error: error.message });
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500
                ? "Error creating stripe order"
                : error.message,
            ...(error.code && { code: error.code })
        });
    }
}

const getCheckoutPaymentStatus = async (req, res) => {
    const checkoutSessionId = req.query.session_id;
    if (
        typeof checkoutSessionId !== "string" ||
        checkoutSessionId.length > 255 ||
        !checkoutSessionId.startsWith("cs_")
    ) {
        return res.status(400).json({
            success: false,
            message: "A valid Checkout session ID is required"
        });
    }

    const payment = await PaymentModel.findOne({
        checkoutSessionId,
        user: req.user.id
    }).select("status paidAt order");

    if (!payment) {
        return res.status(404).json({
            success: false,
            message: "Checkout payment was not found"
        });
    }

    const orders = await OrderModel.find({
        _id: { $in: payment.order },
        user: req.user.id
    }).select("product");

    return res.status(200).json({
        success: true,
        paymentStatus: payment.status,
        paidAt: payment.paidAt || null,
        purchasedProductIds: orders.map(order => String(order.product))
    });
};

const stripeWebhook = async (req, res) => {
    const signature = req.headers["stripe-signature"];
    let event;

    if (!Buffer.isBuffer(req.body)) {
        logger.warn("Stripe webhook rejected because raw body was missing");
        return res.status(400).send("Webhook Error: raw request body is required");
    }
    try {
        event = stripe.webhooks.constructEvent(req.body, signature, configData.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        logger.warn("Stripe webhook signature verification failed", { error: err.message });
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if ([
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
        "checkout.session.expired",
        "checkout.session.async_payment_failed",
        "refund.created",
        "refund.failed",
        "refund.updated",
        "charge.refunded"
    ].includes(event.type)) {
        try {
            await handleStripeWebhookService(event);
            res.status(200).json({ received: true });
        } catch (error) {
            logger.error("Stripe webhook handling failed", {
                eventId: event.id,
                error: error.message
            });
            res.status(500).send("Internal Server Error");
        }
    } else {
        res.status(200).json({ received: true });
    }
}

module.exports = {
    createStripeOrder,
    getCheckoutPaymentStatus,
    stripeWebhook,
}