const {Router} = require("express");
const stripeWebhookRouter = Router();

const { validateAccessToken } = require("../../../../middleware/auth.middleware");
const { requireCustomer } = require("../../../../middleware/role.middleware");
const { orderValidation } = require("../../../../middleware/order.middleware");
const { createStripeOrder } = require("./payment.controller.js");

stripeWebhookRouter.get("/", (req, res) => {
    res.status(200).json({ message: "Stripe webhook received successfully" });
});

stripeWebhookRouter.post(
    "/checkOut",
    validateAccessToken,
    requireCustomer,
    orderValidation,
    createStripeOrder
);
module.exports = stripeWebhookRouter;