const { Router } = require("express");
const { getSellerById,
    getApprovedSeller,
    getAllProducts,
    isactiveProducts,
    getActiveProducts
} = require("./seller.controller.js");

const { checkRole, isownerOrAdmin } = require("../../middleware/role.middleware.js");
const { validateAccessToken, findUserById } = require("../../middleware/auth.middleware.js");

const sellerRouter = Router();

sellerRouter.patch("/product/toggal-activation/:id", validateAccessToken, isactiveProducts)
sellerRouter.get("/products", validateAccessToken, isownerOrAdmin, getAllProducts)
sellerRouter.get("/active-products/:userId", findUserById, getActiveProducts)
sellerRouter.get("/any/:id", validateAccessToken, isownerOrAdmin, getSellerById)
sellerRouter.get("/:id", getApprovedSeller)

module.exports = sellerRouter;