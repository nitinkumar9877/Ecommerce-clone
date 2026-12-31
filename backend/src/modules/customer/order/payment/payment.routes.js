const {Router} = require("express");
const stripeCheckoutRouter = Router();

const { validateAccessToken } = require("../../../../middleware/auth.middleware");
const { requireCustomer } = require("../../../../middleware/role.middleware");
const { orderValidation } = require("../../../../middleware/order.middleware");
const {
    createStripeOrder,
    getCheckoutPaymentStatus
} = require("./payment.controller.js");

stripeCheckoutRouter.get("/", (req, res) => {
    res.status(200).json({ message: "Stripe webhook received successfully" });
});

stripeCheckoutRouter.post(
    "/checkOut",
    validateAccessToken,
    requireCustomer,
    orderValidation,
    createStripeOrder
);
stripeCheckoutRouter.get(
    "/status",
    validateAccessToken,
    requireCustomer,
    getCheckoutPaymentStatus
);
module.exports = stripeCheckoutRouter;