const checkRole = (req, res, next) => {
    const userRole = req.user.role;
    if (userRole === "admin" || userRole === "seller") {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to access this resource"
        })
    }
}

const requireAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Only administrators can create admin accounts"
        });
    }

    next();
};

module.exports = { checkRole, requireAdmin };
