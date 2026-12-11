const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware");
const { requireSeller } = require("../../middleware/role.middleware");
const { createProduct, getAllProducts, updateProduct, updateProductContent, updateProductImage } = require("./products.controller");
const { ProductMiddleware, uploadProductImages, checkProductAndOwner } = require("./products.middleware.js");
const productsRouter = Router();

productsRouter.post(
    "/create-product",
    validateAccessToken,
    requireSeller,
    uploadProductImages,
    ProductMiddleware,
    createProduct
);

productsRouter.get("/", getAllProducts);

productsRouter.patch("/:id/update-product-content",
    validateAccessToken,
    checkProductAndOwner,
    ProductMiddleware,
    updateProductContent
);

productsRouter.patch("/:id/update-product-image",
    validateAccessToken,
    checkProductAndOwner,
    uploadProductImages,
    updateProductImage
);

module.exports = productsRouter;