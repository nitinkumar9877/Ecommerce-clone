const { Router } = require("express");

const { registerAccount } = require("../controllers/auth.controller.js");
const { registerValidationsSchema } = require("../validations/user.validation.js");
const {validate} = require("../middlewares/validate.middleware.js");

const apiRoutes = Router();

apiRoutes.post(
    "/auth/register",
    validateRegisterMiddleware(registerValidationsSchema),
    registerAccount
);

module.exports = apiRoutes;