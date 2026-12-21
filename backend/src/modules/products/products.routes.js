const { Router } = require("express");
const { validateAccessToken } = require("../../middleware/auth.middleware");
const { requireSeller, checkRole } = require("../../middleware/role.middleware");
const {
    createProduct,
    getAllActiveProducts,
    updateProductContent,
    updateProductImage,
    deleteProduct,
    getSellerActiveProducts,
    getProduct
} = require("./products.controller");

const { ProductMiddleware, uploadProductImages, checkProduct, checkProductOwner} = require("../../middleware/products.middleware.js");
const productsRouter = Router();

productsRouter.post(
    "/create-product",
    validateAccessToken,
    requireSeller,
    uploadProductImages,
    ProductMiddleware,
    createProduct
);

productsRouter.patch("/:id/update-product-content",
    validateAccessToken,
    checkProduct, checkProductOwner,
    ProductMiddleware,
    updateProductContent
);

productsRouter.patch("/:id/update-product-image",
    validateAccessToken,
    checkProduct, checkProductOwner,
    uploadProductImages,
    updateProductImage
);

productsRouter.delete("/:id/delete-product",
    validateAccessToken,
    checkProduct, checkProductOwner,
    deleteProduct
);

productsRouter.get("/:id",
    checkProduct,
    getProduct
);

productsRouter.get("/", getAllActiveProducts);


module.exports = productsRouter;