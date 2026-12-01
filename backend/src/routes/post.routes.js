const { Router } = require("express");

const { registerUserAccount, registerSallerAccount, loginAccount, logoutAccount, genNewAccessToken } = require("../controllers/auth.controller.js");
const { registerValidationsSchema, loginValidationsSchema } = require("../validations/user.validation.js");
const { validateRegisterMiddleware, validateLoginMiddleware, validateAccessToken } = require("../middleware/auth.middleware.js");

const apiRoutes = Router();

apiRoutes.post("/auth/register", validateRegisterMiddleware(registerValidationsSchema), registerUserAccount);
apiRoutes.post("/auth/register/seller", validateRegisterMiddleware(registerValidationsSchema), registerSallerAccount);
apiRoutes.post("/auth/login", validateLoginMiddleware(loginValidationsSchema), loginAccount);
apiRoutes.post("/auth/logout", validateAccessToken, logoutAccount);
apiRoutes.post("/auth/gen-token", genNewAccessToken);
module.exports = apiRoutes;