const jwt = require("jsonwebtoken")
const crypto = require("node:crypto");
const configData = require("../config/environment.config");
const userModel = require("../model/user.model");
const PasswordForgetModel = require("../model/password-reset.model");
const TokenModel = require("../model/token.model");
const logger = require("../utils/logger.js");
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
        const decoded = jwt.verify(accessToken, configData.JWT_ACCESS_SECRET, {
            algorithms: ["HS256"]
        });
        if (decoded.tokenType !== "access") {
            return res.status(401).json({
                success: false,
                message: "Invalid access token type"
            });
        }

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

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }
        if (decoded.role && decoded.role !== user.role) {
            return res.status(401).json({
                success: false,
                message: "Invalid access token payload"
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

        logger.error("Access token validation failed", { error: error.message });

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
        const decoded = jwt.verify(refreshToken, configData.JWT_REFRESH_SECRET, {
            algorithms: ["HS256"]
        });
        if (decoded.tokenType !== "refresh") {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token type"
            });
        }
        const userId = decoded.userid;
        const deviceId = decoded.deviceId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token payload"
            });
        }
        if (!deviceId || req.cookies?.deviceId !== deviceId) {
            return res.status(401).json({
                success: false,
                message: "Invalid device session"
            });
        }
        const refreshTokenHash = crypto
            .createHash("sha256")
            .update(refreshToken)
            .digest("hex");
        const session = await TokenModel.findOne({
            userId,
            deviceId,
            refreshTokenHash,
            expiresAt: { $gt: new Date() }
        });
        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Refresh session is revoked or expired"
            });
        }
        req.refreshSessionValidated = true;
        req.refreshSession = session;
        const user = await userModel.findById(userId)
            .select("-password");
        if (!user || !user.isActive) {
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

        logger.error("Refresh token validation failed", { error: error.message });

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const validateEmailMiddleware = (emailValidationSchema) => {
    return (req, res, next) => {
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
        logger.error("User lookup failed", { error: error.message });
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
        logger.error("User lookup failed", { error: error.message });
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
        if (otpRecord.deliveryStatus &&
            otpRecord.deliveryStatus !== "DELIVERED") {
            return res.status(400).json({
                success: false,
                message: "OTP delivery could not be confirmed"
            });
        }
        if (
            otpRecord.deviceToken &&
            (!req.cookies?.deviceId ||
                otpRecord.deviceToken !== req.cookies.deviceId)
        ) {
            return res.status(403).json({
                success: false,
                message: "OTP request does not belong to this device"
            });
        }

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
        logger.error("OTP request lookup failed", { error: error.message });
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
