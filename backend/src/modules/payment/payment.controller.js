const stripe = require("../../config/stripe.config.js");
const configData = require("../../config/environment.config.js");
const logger = require("../../utils/logger.js");
const { handleStripeWebhookService } = require("../customer/order/payment/payment.services.js");

const stripeWebhook = async (req, res) => {
    const signature = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, signature, configData.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        logger.warn("Legacy webhook signature verification failed", { error: err.message });
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        if (session.payment_status !== "paid") {
            return res.status(200).json({ received: true });
        }
        try {
            await handleStripeWebhookService(event);
            res.status(200).json({ received: true });
        } catch (error) {
            logger.error("Legacy webhook handling failed", { error: error.message });
            res.status(500).send('Internal Server Error');
        }
    } else {
        res.status(200).json({ received: true });
    }
}
module.exports = {
    stripeWebhook,
};
