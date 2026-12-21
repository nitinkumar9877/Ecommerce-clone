const { updateHeaderSchema } = require("../modules/header/header.validation");

const parseArrayField = (value) => {
    if (Array.isArray(value)) {
        return value;
    }
    if (typeof value !== "string") {
        return null;
    }
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : null;
    } catch {
        return null;
    }
};

const headerValidationMiddleware = async (req, res, next) => {
    const navLinks = parseArrayField(req.body.navLinks);
    const authLinks = parseArrayField(req.body.authLinks);
    const { searchPlaceholder, registerLabel } = req.body;

    if (!searchPlaceholder || !registerLabel || !navLinks || !authLinks) {
        return res.status(400).json({
            success: false,
            message: "searchPlaceholder, registerLabel, navLinks, and authLinks are required",
        });
    }

    const header = {
        searchPlaceholder,
        registerLabel,
        navLinks,
        authLinks
    };

    try {
        const checkData = await updateHeaderSchema.safeParseAsync(header);
        if (!checkData.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid header data",
                errors: checkData.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
        }
        req.validatedHeader = checkData.data;
        return next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to validate header",
            error: error.message,
        });
    }
};

module.exports = { headerValidationMiddleware };