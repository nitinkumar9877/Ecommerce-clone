const { Router } = require("express");
const { validateAccessToken } = require("../../../middleware/auth.middleware.js");
const { requireSeller } = require("../../../middleware/role.middleware.js");
const {
    getSellerOrders,
    getCancelledOrders,
    confirmOrder,
    getOrderById,
    getAllCompletedOrders,
    getAllPendingConfirmationOrders,
    completeProcessing,
    getCompletedDeliveries,
    getAllReturnedOrders,
    transitionOrderStatus,
    collectCodPayment
} = require("./order.controller.js");

const orderRoutes = Router();

orderRoutes.get("/", validateAccessToken, requireSeller, getSellerOrders);
orderRoutes.get("/cancelled", validateAccessToken, requireSeller, getCancelledOrders);
orderRoutes.get("/completed", validateAccessToken, requireSeller, getAllCompletedOrders);
orderRoutes.get("/pending-confirmation", validateAccessToken, requireSeller, getAllPendingConfirmationOrders);
orderRoutes.get("/get-complete-delivery", validateAccessToken, requireSeller, getCompletedDeliveries);
orderRoutes.patch("/confirmed/:orderID", validateAccessToken, requireSeller, confirmOrder);
orderRoutes.patch("/complete-processing-step/:orderID", validateAccessToken, requireSeller, completeProcessing);
orderRoutes.patch("/:orderID/status", validateAccessToken, requireSeller, transitionOrderStatus);
orderRoutes.patch("/:orderID/collect-cod-payment", validateAccessToken, requireSeller, collectCodPayment);
orderRoutes.get("/returned", validateAccessToken, requireSeller, getAllReturnedOrders);
orderRoutes.get("/:orderID", validateAccessToken, requireSeller, getOrderById);


module.exports = orderRoutes;