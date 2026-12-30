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

orderRouter.use("/stripe-webhook", stripeCheckoutRouter);
orderRouter.post(
    "/cod",
    validateAccessToken,
    requireCustomer,
    orderValidation,
    createCodOrder
);
orderRouter.get("/cancelled", validateAccessToken, requireCustomer, allCancelOrders);
orderRouter.get("/completed", validateAccessToken, requireCustomer, allCompletedOrders);
orderRouter.patch("/:orderId/cancel", validateAccessToken, requireCustomer, fetchOrder, checkOrderOwnership, cancelOrder);
orderRouter.get("/", validateAccessToken, requireCustomer, getCustomerOrders);
orderRouter.get("/:orderId", validateAccessToken, requireCustomer, getCustomerOrderByOrderId);

module.exports = orderRouter;