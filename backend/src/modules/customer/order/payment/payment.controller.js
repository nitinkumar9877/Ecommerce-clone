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
        return res.status(500).json({
            success: false,
            message: "Error creating stripe order",
            error: error.message
        });
    }
}

const stripeWebhook = async (req, res) => {
    const signature = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, signature, configData.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        try {
            await handleStripeWebhookService(session);
            res.status(200).json({ received: true });
        } catch (error) {
            console.error('Error handling checkout session completed:', error);
            res.status(500).send('Internal Server Error');
        }
    } else {
        res.status(200).json({ received: true });
    }
}

module.exports = {
    createStripeOrder,
    stripeWebhook
}