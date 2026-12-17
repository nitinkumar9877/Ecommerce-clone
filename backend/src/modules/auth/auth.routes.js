const { Router } = require("express");
const { registerValidationsSchema
    , loginValidationsSchema
    , emailValidationSchema } = require("./auth.validation.js");

const { registerUser
    , registerSeller
    , registerAdmin
    , login, logout
    , genNewAccessToken
    , resetPassword, verifyOtpController
    , getMe, forgotPasswordOtp } = require('./auth.controller.js');

const { validateRegisterMiddleware
    , validateLoginMiddleware
    , validateAccessToken
    , validateRefreshToken
    , findUserByEmail
    , validateEmailMiddleware
    , findOtp, findUserById } = require("../../middleware/auth.middleware.js");

const { requireAdmin } = require("../../middleware/role.middleware.js")

const authRouter = Router();
authRouter.post("/register", validateRegisterMiddleware(registerValidationsSchema), registerUser);
authRouter.post("/register/seller", validateRegisterMiddleware(registerValidationsSchema), registerSeller);
authRouter.post("/register/admin",
    validateAccessToken,
    requireAdmin,
    validateRegisterMiddleware(registerValidationsSchema),
    registerAdmin);
authRouter.post("/login", validateLoginMiddleware(loginValidationsSchema), login)
authRouter.post("/logout", validateRefreshToken, logout)
authRouter.post("/gen-new-access-token", validateRefreshToken, genNewAccessToken);
authRouter.post("/reset-password", validateAccessToken, resetPassword);
authRouter.get("/me", validateAccessToken, getMe);
authRouter.post("/forgot-password/otp", validateEmailMiddleware(emailValidationSchema), findUserByEmail, forgotPasswordOtp);
authRouter.post("/verify-otp", findOtp, findUserById, verifyOtpController);

module.exports = authRouter