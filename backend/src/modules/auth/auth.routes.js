const { Router } = require("express");
const { registerValidationsSchema
    , loginValidationsSchema
    , emailValidationSchema,
    otpValidationSchema,
    newPasswordValidationSchema} = require("./auth.validation.js");

const { registerUser
    , registerSeller
    , registerAdmin
    , login, logout
    , genNewAccessToken
    , resetPassword, verifyOtpController
    , getMe, forgotPasswordOtp,
    generateNewPasswordController } = require('./auth.controller.js');

const { validateRegisterMiddleware
    , validateLoginMiddleware
    , validateAccessToken
    , validateRefreshToken
    , validateEmailMiddleware
    , findresetRequest, findUserById,
    validateOtpMiddleware,
    validatePasswordMiddleware} = require("../../middleware/auth.middleware.js");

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
authRouter.post(
    "/reset-password",
    validateAccessToken,
    validatePasswordMiddleware(newPasswordValidationSchema),
    resetPassword
);
authRouter.get("/me", validateAccessToken, getMe);
authRouter.post("/send-otp", validateEmailMiddleware(emailValidationSchema), forgotPasswordOtp);
authRouter.post("/verify-otp", validateOtpMiddleware(otpValidationSchema), findresetRequest, findUserById, verifyOtpController);
authRouter.post("/generate-new-password", validatePasswordMiddleware(newPasswordValidationSchema), findresetRequest, findUserById, generateNewPasswordController);

module.exports = authRouter