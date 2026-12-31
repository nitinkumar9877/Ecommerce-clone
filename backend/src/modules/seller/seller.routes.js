const { Router } = require("express");
const orderRoutes = require("./orders/order.routes.js");
const { isownerOrAdmin, requireSeller } = require("../../middleware/role.middleware.js");
const { validateAccessToken, findUserById } = require("../../middleware/auth.middleware.js");
const { getSellerById,
    getApprovedSeller,
    getAllProducts,
    isactiveProducts,
    getActiveProducts
} = require("./seller.controller.js");

const sellerRouter = Router();

sellerRouter.patch("/product/toggle-activation/:id", validateAccessToken, requireSeller, isactiveProducts);
sellerRouter.get("/products", validateAccessToken, isownerOrAdmin, getAllProducts);
sellerRouter.use("/order", orderRoutes);
sellerRouter.get("/active-products/:userId", findUserById, getActiveProducts);
sellerRouter.get("/any/:id", validateAccessToken, isownerOrAdmin, getSellerById);
sellerRouter.get("/:id", getApprovedSeller);



module.exports = sellerRouter;