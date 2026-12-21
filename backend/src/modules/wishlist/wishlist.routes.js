const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware.js");
const { requireCustomer } = require("../../middleware/role.middleware");
const { checkProduct } = require("../../middleware/products.middleware");
const { checkWishlistProductEligibility } = require("../../middleware/wishlist.middleware");
const { IsProductInWish, getUserAllWishListProducts } = require("./wishlist.controller");
const wishlistRouter = Router();

wishlistRouter.post("/isProductInWishList/:id", validateAccessToken, requireCustomer, checkProduct, checkWishlistProductEligibility, IsProductInWish);
wishlistRouter.get("/getAll", validateAccessToken, requireCustomer, getUserAllWishListProducts);

module.exports = wishlistRouter;