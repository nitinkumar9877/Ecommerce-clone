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
    console.log("Received Stripe webhook event:", req.body);
    console.log("Stripe signature header:", req.headers['stripe-signature']);
    const signature = req.headers['stripe-signature'];
    let event;
    
    try {
        event = stripe.webhooks.constructEvent(req.body, signature, configData.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    
    console.log("event type:", req.body.type);
    if (event.type === 'checkout.session.completed' 
    // && session.payment_status === "paid"    
    ) {
        const session = event.data.object;
        console.log('Received checkout.session.completed event:', session);
        console.log('Session ID:', session.id);
        console.log('Payment Status:', session.payment_status);
        try {
            await handleStripeWebhookService(session);
            console.log('Successfully handled checkout session completed event');
            res.status(200).json({ received: true });
        } catch (error) {
            console.error('Error handling checkout session completed:', error);
            res.status(500).send('Internal Server Error');
        }
    } else {
        console.log('Received unhandled event type:', event.type);
        res.status(200).json({ received: true });
    }
}

module.exports = {
    createStripeOrder,
    stripeWebhook,
}