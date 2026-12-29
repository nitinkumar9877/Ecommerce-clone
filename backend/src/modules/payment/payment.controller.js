const stripeWebhook = async (req, res) => {
    const signature = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, signature, configData.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed' &&
        session.payment_status === "paid") {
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
    stripeWebhook,
};