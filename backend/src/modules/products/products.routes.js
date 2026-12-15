const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware");
const { requireSeller, checkRole } = require("../../middleware/role.middleware");
const {
    createProduct,
    getAllActiveProducts,
    updateProductContent,
    updateProductImage,
    deleteProduct,
    getSellerActiveProducts
} = require("./products.controller");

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

productsRouter.get("/", getAllActiveProducts);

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

productsRouter.delete("/:id/delete-product",
    validateAccessToken,
    checkProductAndOwner,
    deleteProduct
);

productsRouter.delete("/:id/delete-product",
    validateAccessToken,
    checkProductAndOwner,
    deleteProduct
);

productsRouter.get("/:id/seller-active-products",
    getSellerActiveProducts
);


module.exports = productsRouter;