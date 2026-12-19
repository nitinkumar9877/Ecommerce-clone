const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware.js");
const { requireAdmin, checkRole } = require("../../middleware/role.middleware.js");
const { getAllSellers, getSellerById, isApprovedSeller,getActiveSellerById } = require("./admin.controller.js");
const adminRouter = Router();

adminRouter.get("/get-all-sellers", validateAccessToken, requireAdmin, getAllSellers);
adminRouter.get("/get-seller/:id", validateAccessToken, checkRole, getSellerById);
adminRouter.patch("/update-seller-approval/:id", validateAccessToken,requireAdmin, isApprovedSeller);
module.exports = adminRouter;