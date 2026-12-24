const { Router } = require("express");
const orderRouter = Router();

const {validateAccessToken} = require("../../../middleware/auth.middleware.js");
const {requireCustomer} = require("../../../middleware/role.middleware.js");
const {orderValidation} = require("../../../middleware/order.middleware.js");
const {
    createCodOrder,
    getCustomerOrders,
    getCustomerOrderByOrderId,
    cancelOrder,
    allCancelOrders,
    allCompletedOrders
} = require("./order.controller.js");

orderRouter.post(
    "/cod",
    validateAccessToken,
    requireCustomer,
    orderValidation,
    createCodOrder
);
orderRouter.get("/", validateAccessToken, requireCustomer, getCustomerOrders);
orderRouter.patch(
    "/:orderId/cancel",
    validateAccessToken,
    requireCustomer,
    cancelOrder
);
orderRouter.get("/cancelled", validateAccessToken, requireCustomer, allCancelOrders);
orderRouter.get("/completed", validateAccessToken, requireCustomer, allCompletedOrders);
orderRouter.get("/:orderId", validateAccessToken, requireCustomer, getCustomerOrderByOrderId);

module.exports = orderRouter;