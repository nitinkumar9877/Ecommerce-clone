const { Router } = require("express");

const { registerUserAccount, registersellerAccount, registerAdminAccount, loginAccount, logoutAccount, genNewAccessToken, forgetPassword, resetPassword, getMe } = require("../controllers/auth.controller.js");
const { sellerApprovedFromAdmin, getAllsellers, getAllUsers, generateNewCategory, isApproveCategory } = require("../controllers/admin.controller.js");
const { registerValidationsSchema, loginValidationsSchema } = require("../validations/user.validation.js");
const { validateRegisterMiddleware, validateLoginMiddleware, validateAccessToken } = require("../middleware/auth.middleware.js");
const { checkRole } = require("../middleware/role.middleware.js");
const { createProduct, updateProductDetails } = require("../controllers/seller.controller.js");
const uploadImgMulter = require("../config/multer.config.js");
const { allProductsBySellerId, allProductsByCategoryId, getProduct } = require("../controllers/product.controller.js");
const { createHeader, createBanner } = require("../controllers/createHomepage.controller.js");
const { getHeader, getBanner } = require("../controllers/getHomePage.controller.js");

const apiRoutes = Router();

// apiRoutes.post("/auth/register", validateRegisterMiddleware(registerValidationsSchema), registerUserAccount);
// apiRoutes.post("/auth/register/seller", validateRegisterMiddleware(registerValidationsSchema), registersellerAccount);
// apiRoutes.post("/auth/register/admin", validateRegisterMiddleware(registerValidationsSchema), registerAdminAccount);
// apiRoutes.post("/auth/login", validateLoginMiddleware(loginValidationsSchema), loginAccount);
// apiRoutes.post("/auth/logout", validateAccessToken, logoutAccount);
// apiRoutes.post("/auth/gen-token", genNewAccessToken);
// apiRoutes.post("/auth/forget-password", forgetPassword);  // not working properly because of not complete controller function
// apiRoutes.post("/auth/reset-password", validateAccessToken, resetPassword);

apiRoutes.get("/user/me", validateAccessToken, getMe);

apiRoutes.post("/admin/sellers/:id/approval", validateAccessToken, checkRole, sellerApprovedFromAdmin);
apiRoutes.post("/admin/category/:id/approval", validateAccessToken, checkRole, isApproveCategory);

apiRoutes.get("/admin/get-sellers", validateAccessToken, checkRole, getAllsellers);
apiRoutes.get("/admin/get-users", validateAccessToken, checkRole, getAllUsers);
apiRoutes.post("/admin/generate-category", validateAccessToken, checkRole, generateNewCategory);


apiRoutes.post("/seller/upload-product", validateAccessToken, checkRole, uploadImgMulter.array("images", 5), createProduct);
// apiRoutes.delete("/product/:id/delete-product", validateAccessToken, checkRole, deleteProduct);
module.exports = apiRoutes;
apiRoutes.get("/seller/:id/products", allProductsBySellerId);
apiRoutes.get("/category/:id/products", allProductsByCategoryId);
apiRoutes.get("/product/:id", getProduct);

apiRoutes.patch("/product/:id/update-details", validateAccessToken, checkRole, updateProductDetails);

apiRoutes.post("/admin/generate-header", validateAccessToken, checkRole, uploadImgMulter.single("logo"),createHeader);
apiRoutes.get("/header", getHeader);

apiRoutes.post("/admin/generate-banner", validateAccessToken, checkRole, uploadImgMulter.single("image"),createBanner);
apiRoutes.get("/banner", getBanner);