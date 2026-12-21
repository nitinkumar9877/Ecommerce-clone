const jwt = require("jsonwebtoken")
const configData = require("../config/environment.config");
const userModel = require("../model/user.model");
const PasswordForgetModel = require("../model/password-reset.model");
const validateRegisterMiddleware = (registerValidationsSchema) => {
    return (req, res, next) => {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object"
            });
        }

        const { username, name, email, password, phoneNum } = req.body;
        if (!username || !name || !email || !password || !phoneNum) {
            return res.status(400).json({
                success: false,
                message: "username, name, email, password, phone-Number are required"
            });
        };

        const result = registerValidationsSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "This is not valid data",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        };

        req.data = result.data;
        next();
    }
}

const validateLoginMiddleware = (loginValidationsSchema) => {
    return (req, res, next) => {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object"
            });
        }

        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            })
        }
        const result = loginValidationsSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "This is not a valid data",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            })
        }
        req.data = result.data;
        next();
    }
}

const validateAccessToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access token is missing",
            });
        }
        const accessToken = authHeader.split(" ")[1];
        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message: "Access token is missing"
            });
        }
        // 2. Verify access token
        const decoded = jwt.verify(accessToken, configData.JWT_ACCESS_SECRET);

        // 3. Extract user ID
        const userId = decoded.userid;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid access token payload"
            });
        }

        // 4. Find user in database
        const user = await userModel.findById(userId)
            .select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        // 5. Attach authenticated user
        req.user = user;
        // 6. Continue request
        next();

    } catch (error) {

        // Handle JWT-specific errors
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired access token"
            });
        }

        console.error("Access Token Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const validateRefreshToken = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.RefreshToken;
        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "You are not logged in."
            });
        }
        const decoded = jwt.verify(refreshToken, configData.JWT_REFRESH_SECRET);
        const userId = decoded.userid;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token payload"
            });
        }
        const user = await userModel.findById(userId)
            .select("-password");
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }
        req.user = user;
        next();
    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token"
            });
        }

        console.error("Refresh Token Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const validateEmailMiddleware = (emailValidationSchema) => {
    return (req, res, next) => {
        console.log("A");
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object"
            });
        }

        const { email } = req.body;
        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const result = emailValidationSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "This is not valid data",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        req.data = result.data;
        next();
    };
};

const validateOtpMiddleware = (otpValidationSchema) => {
    return (req, res, next) => {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object"
            });
        }

        const { otp } = req.body;
        if (!otp) {
            return res.status(400).json({
                success: false,
                message: "OTP is required"
            });
        }

        const result = otpValidationSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "This is not valid data",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        req.data = result.data;
        next();
    };
};

const validatePasswordMiddleware = (passwordValidationSchema) => {
    return (req, res, next) => {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object"
            });
        }

        const password = req.body.newPassword ?? req.body.password;
        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Password is required"
            });
        }
        const result = passwordValidationSchema.safeParse({ newPassword: password });
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "This is not valid data",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        req.data = result.data;
        next();
    };
};

const findUserByEmail = async (req, res, next) => {
    try {
        const { email } = req.body;
        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        req.user = user;
        next();
    } catch (error) {
        console.error("Find User Error:", error);
        return res.status(404).json({
            success: false,
            message: "user not found"
        });
    };
}

const findUserById = async (req, res, next) => {
    try {
        const userId = req.userId || req.params?.userId || req.body?.userId || req.query?.userId || req.products?._id ||req.params?.id  ;
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        req.user = user;
        next();
    } catch (error) {
        console.error("Find User Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to find user"
        });
    };
}

const findresetRequest = async (req, res, next) => {
    try {
        const { resetRequestId } = req.body || {};
        if (typeof resetRequestId !== "string" || !resetRequestId.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid reset request ID is required"
            });
        }

        const otpRecord = await PasswordForgetModel.findOne({
            resetRequestId: resetRequestId.trim(),
            method: "otp"
        });
        if (!otpRecord) {
            return res.status(404).json({
                success: false,
                message: "OTP request not found"
            });
        }

        if (!otpRecord.otpHash || !otpRecord.expiresAt || otpRecord.expiresAt <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "OTP has expired"
            });
        };

        const isGeneratePasswordRequest = req.path === "/generate-new-password";
        if (!isGeneratePasswordRequest && otpRecord.attempts >= 5) {
            return res.status(429).json({
                success: false,
                message: "Maximum OTP attempts exceeded"
            });
        }

        if (isGeneratePasswordRequest) {
            if (!otpRecord.isOtpVerified || otpRecord.consumedAt !== null) {
                return res.status(400).json({
                    success: false,
                    message: "OTP has not been verified"
                });
            }
        } else if (otpRecord.isOtpVerified || otpRecord.consumedAt !== null) {
            return res.status(400).json({
                success: false,
                message: "OTP has already been verified"
            });
        };
        req.otpRecord = otpRecord;
        req.userId = otpRecord.userId;
        next();
    } catch (error) {
        console.error("Find OTP Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

module.exports = {
    validateRegisterMiddleware,
    validateLoginMiddleware,
    validateAccessToken,
    validateRefreshToken,
    validateEmailMiddleware,
    findUserByEmail,
    findresetRequest,
    findUserById,
    validateOtpMiddleware,
    validatePasswordMiddleware
};
