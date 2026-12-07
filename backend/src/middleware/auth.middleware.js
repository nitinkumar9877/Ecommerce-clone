const jwt = require("jsonwebtoken")
const configData = require("../config/environment.config");
const userModel = require("../model/user.model");

const validateRegisterMiddleware = (registerValidationsSchema) => {
    return (req, res, next) => {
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
                messsage: "This is not a valid data",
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
        console.log("=============================middelware start============================");
        // 1. Get access token from cookies
        const accessToken = req.cookies?.AccessToken;

        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message: "Access token is missing"
            });
        }
        console.log("Access token : ", accessToken);

        const deviceId = req.get("x-device-id");
        if (!deviceId) {
            throw new Error("Device ID is required");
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
        console.log("=============================middelware end============================");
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

module.exports = { validateRegisterMiddleware, validateLoginMiddleware, validateAccessToken };