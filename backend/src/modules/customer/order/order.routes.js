const { Router } = require("express");
const orderRouter = Router();

const stripeCheckoutRouter = require("./payment/payment.routes.js");

const { validateAccessToken } = require("../../../middleware/auth.middleware.js");
const { requireCustomer } = require("../../../middleware/role.middleware.js");
const { orderValidation, fetchOrder, checkOrderOwnership } = require("../../../middleware/order.middleware.js");

const {
    createCodOrder,
    getCustomerOrders,
    getCustomerOrderByOrderId,
    cancelOrder,
    allCancelOrders,
    allCompletedOrders
} = require("./order.controller.js");

// Stripe webhook
orderRouter.use("/stripe-webhook", stripeCheckoutRouter);

// Create order
orderRouter.post(
    "/cod",
    validateAccessToken,
    requireCustomer,
    orderValidation,
    createCodOrder
);

// Specific orders lists
orderRouter.get("/cancelled", validateAccessToken, requireCustomer, allCancelOrders);
orderRouter.get("/completed", validateAccessToken, requireCustomer, allCompletedOrders);

// Individual order actions
orderRouter.patch("/:orderId/cancel", validateAccessToken, requireCustomer, fetchOrder, checkOrderOwnership, cancelOrder);

// Customer orders
orderRouter.get("/", validateAccessToken, requireCustomer, getCustomerOrders);

// Dynamic route MUST be last
orderRouter.get("/:orderId", validateAccessToken, requireCustomer, getCustomerOrderByOrderId);

module.exports = orderRouter;