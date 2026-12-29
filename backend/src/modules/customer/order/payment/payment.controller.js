const { PAYMENT_METHODS } = require("../order.constants.js");
const { createOrderService } = require("../order.services");
const { paymentService, handleStripeWebhookService } = require("./payment.services.js");
const stripe = require("../../../../config/stripe.config.js");
const configData = require("../../../../config/environment.config.js");

const createStripeOrder = async (req, res) => {
    try {
        const customerId = req.user.id;
        const orderData = req.data;
        const result = await createOrderService(
            PAYMENT_METHODS.STRIPE,
            orderData,
            customerId
        );
        const hasAcceptedOrders = result.eligibleOrders.length > 0;
        const payment = hasAcceptedOrders
            ? await paymentService(result, customerId)
            : null;
        return res.status(hasAcceptedOrders ? 201 : 422).json({
            success: hasAcceptedOrders,
            message: hasAcceptedOrders
                ? "Eligible products have been ordered successfully"
                : "No products were eligible for ordering",
            ...result,
            order: hasAcceptedOrders ? result.eligibleOrders[0] : null,
            payment
        });
    } catch (error) {
        console.error("Create Stripe order error:", error);
        return res.status(500).json({
            success: false,
            message: "Error creating stripe order",
            error: error.message
        });
    }
}

const stripeWebhook = async (req, res) => {
    const signature = req.headers["stripe-signature"];
    let event;

    if (!Buffer.isBuffer(req.body)) {
        console.error("Stripe webhook body was not received as a raw buffer");
        return res.status(400).send("Webhook Error: raw request body is required");
    }
    try {
        event = stripe.webhooks.constructEvent(req.body, signature, configData.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if ([
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
        "checkout.session.expired",
        "checkout.session.async_payment_failed"
    ].includes(event.type)) {
        try {
            await handleStripeWebhookService(event);
            res.status(200).json({ received: true });
        } catch (error) {
            console.error(`Error handling Stripe event ${event.id}:`, error);
            res.status(500).send("Internal Server Error");
        }
    } else {
        console.log("Received unhandled event type:", event.type);
        res.status(200).json({ received: true });
    }
}

module.exports = {
    createStripeOrder,
    stripeWebhook,
}