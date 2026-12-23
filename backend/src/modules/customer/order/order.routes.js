const { Router } = require('express');
const { validateAccessToken } = require('../../../middleware/auth.middleware.js');
const { requireCustomer } = require('../../../middleware/role.middleware.js');
const {
    orderValidation,
    fetchProductsUsingIds,
    checkSellersActiveUsingProducts
} = require('../../../middleware/order.middleware.js');

const {
    createCodOrder,
    getCustomerOrders,
    getCustomerOrderByOrderId,
    cancelOrder,
    allCancelOrders,
    allCompletedOrders
} = require('./order.controller.js');

const orderRouter = Router();

orderRouter.post("/cod",
    validateAccessToken,
    requireCustomer,
    orderValidation,
    fetchProductsUsingIds,
    checkSellersActiveUsingProducts,
    createCodOrder
);

orderRouter.get("/", validateAccessToken, requireCustomer, getCustomerOrders);
orderRouter.patch("/:orderId/cancel", validateAccessToken, requireCustomer, cancelOrder);
orderRouter.get("/cancelled", validateAccessToken, requireCustomer, allCancelOrders);
orderRouter.get("/completed", validateAccessToken, requireCustomer, allCompletedOrders);
orderRouter.get("/:orderId", validateAccessToken, requireCustomer, getCustomerOrderByOrderId);
module.exports = orderRouter;