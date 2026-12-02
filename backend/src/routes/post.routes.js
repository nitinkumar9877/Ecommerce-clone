const { Router } = require("express");

const { registerUserAccount, registerSallerAccount, registerAdminAccount, loginAccount, logoutAccount, genNewAccessToken, forgetPassword, resetPassword, getMe } = require("../controllers/auth.controller.js");
const { sallerApprovedFromAdmin } = require("../controllers/admin.controller.js");
const { registerValidationsSchema, loginValidationsSchema } = require("../validations/user.validation.js");
const { validateRegisterMiddleware, validateLoginMiddleware, validateAccessToken } = require("../middleware/auth.middleware.js");
const { checkRole } = require("../middleware/role.middleware.js");
const apiRoutes = Router();

apiRoutes.post("/auth/register", validateRegisterMiddleware(registerValidationsSchema), registerUserAccount);
apiRoutes.post("/auth/register/seller", validateRegisterMiddleware(registerValidationsSchema), registerSallerAccount);
apiRoutes.post("/auth/register/admin", validateRegisterMiddleware(registerValidationsSchema), registerAdminAccount);
apiRoutes.post("/auth/login", validateLoginMiddleware(loginValidationsSchema), loginAccount);
apiRoutes.post("/auth/logout", validateAccessToken, logoutAccount);
apiRoutes.post("/auth/gen-token", genNewAccessToken);
apiRoutes.post("/auth/forget-password", forgetPassword);  // not working properly because of not complete controller function
apiRoutes.post("/auth/reset-password", validateAccessToken, resetPassword);


apiRoutes.get("/user/me", validateAccessToken, getMe);

apiRoutes.post("/admin/saller-approved", validateAccessToken, checkRole, sallerApprovedFromAdmin);
module.exports = apiRoutes;