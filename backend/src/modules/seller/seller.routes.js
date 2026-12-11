const { Router } = require("express");
const { getSellerById, getApprovedSeller } = require("./seller.controller.js");
const { checkRole, isownerOrAdmin } = require("../../middleware/role.middleware.js");
const { validateAccessToken } = require("../../middleware/auth.middleware.js");

const sellerRouter = Router();

sellerRouter.get("/any/:id", validateAccessToken, isownerOrAdmin, getSellerById)
sellerRouter.get("/:id", getApprovedSeller)


module.exports = sellerRouter;