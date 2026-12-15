// const { Router } = require("express");

// const { forgetPassword, getMe } = require("../controllers/auth.controller.js");
// const { sellerApprovedFromAdmin, getAllsellers, getAllUsers, generateNewCategory, isApproveCategory } = require("../controllers/admin.controller.js");
// const { validateAccessToken } = require("../middleware/auth.middleware.js");
// const { checkRole } = require("../middleware/role.middleware.js");
// const { createProduct, updateProductDetails } = require("../controllers/seller.controller.js");
// const { uploadImgMulter } = require("../config/multer.config.js");
// const { allProductsBySellerId, allProductsByCategoryId, getProduct } = require("../controllers/product.controller.js");
// const { createHeader, createBanner } = require("../controllers/createHomepage.controller.js");
// const { getHeader, getBanner } = require("../controllers/getHomePage.controller.js");

// const apiRoutes = Router();

// // apiRoutes.post("/auth/forget-password", forgetPassword);  // not working properly because of not complete controller function

// apiRoutes.get("/user/me", validateAccessToken, getMe);

// apiRoutes.post("/admin/sellers/:id/approval", validateAccessToken, checkRole, sellerApprovedFromAdmin);
// apiRoutes.post("/admin/category/:id/approval", validateAccessToken, checkRole, isApproveCategory);

// apiRoutes.get("/admin/get-sellers", validateAccessToken, checkRole, getAllsellers);
// apiRoutes.get("/admin/get-users", validateAccessToken, checkRole, getAllUsers);
// apiRoutes.post("/admin/generate-category", validateAccessToken, checkRole, generateNewCategory);


// apiRoutes.post("/seller/upload-product", validateAccessToken, checkRole, uploadImgMulter.array("images", 5), createProduct);
// // apiRoutes.delete("/product/:id/delete-product", validateAccessToken, checkRole, deleteProduct);
// module.exports = apiRoutes;
// apiRoutes.get("/seller/:id/products", allProductsBySellerId);
// apiRoutes.get("/category/:id/products", allProductsByCategoryId);
// apiRoutes.get("/product/:id", getProduct);

// apiRoutes.patch("/product/:id/update-details", validateAccessToken, checkRole, updateProductDetails);

// apiRoutes.post("/admin/generate-header", validateAccessToken, checkRole, uploadImgMulter.single("logo"), createHeader);
// apiRoutes.get("/header", getHeader);

// apiRoutes.post("/admin/generate-banner", validateAccessToken, checkRole, uploadImgMulter.single("image"), createBanner);
// apiRoutes.get("/banner", getBanner);