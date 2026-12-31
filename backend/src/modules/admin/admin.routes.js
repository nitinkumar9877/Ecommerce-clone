const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware.js");
const { requireAdmin, checkRole } = require("../../middleware/role.middleware.js");
const {
    getAllSellers,
    getSellerById,
    isApprovedSeller,
    createOrderRefund,
    reconcileOrderRefund,
    reconcileOrderPayment
} = require("./admin.controller.js");
const adminRouter = Router();

adminRouter.get("/get-all-sellers", validateAccessToken, requireAdmin, getAllSellers);
adminRouter.get("/get-seller/:id", validateAccessToken, checkRole, getSellerById);
adminRouter.patch("/update-seller-approval/:id", validateAccessToken,requireAdmin, isApprovedSeller);
adminRouter.post("/orders/:orderId/refunds", validateAccessToken, requireAdmin, createOrderRefund);
adminRouter.post("/refunds/:refundId/reconcile", validateAccessToken, requireAdmin, reconcileOrderRefund);
adminRouter.post("/payments/:paymentId/reconcile", validateAccessToken, requireAdmin, reconcileOrderPayment);
module.exports = adminRouter;