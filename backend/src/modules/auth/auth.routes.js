const { Router } = require("express");
const { registerValidationsSchema, loginValidationsSchema } = require("./auth.validation.js")
const { registerUser, registerSeller, registerAdmin, login, logout } = require('./auth.controller.js')
const { validateRegisterMiddleware, validateLoginMiddleware, validateAccessToken } = require("../../middleware/auth.middleware.js")

const authRouter = Router();
authRouter.post("/register", validateRegisterMiddleware(registerValidationsSchema), registerUser);
authRouter.post("/register/seller", validateRegisterMiddleware(registerValidationsSchema), registerSeller);
authRouter.post("/register/Admin", validateRegisterMiddleware(registerValidationsSchema), registerAdmin);
authRouter.post("/login",validateLoginMiddleware(loginValidationsSchema), login)
authRouter.post("/logout", validateAccessToken,logout)

module.exports = authRouter