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

const requireSeller = (req, res, next) => {
    if (req.user?.role !== "seller") {
        return res.status(403).json({
            success: false,
            message: "Only sellers can access this resource"
        });
    }
    next();
};

const isownerOrAdmin = async (req, res, next) => {
    const user = req.user;
    const isOwner = req.params.id === user._id.toString();
    const isAdmin = user.role === "admin";
    if (!isAdmin && !isOwner) {
        return res.status(403).json({
            success: false,
            message: "Only admin or owner are allowed to perform this operation"
        });
    }
    next();
}

const requireCustomer = async (req, res, next) => {
    const user = req.user;
    if (user.role !== "customer") {
        return res.status(403).json({
            success: false,
            message: "Only customers are allow for this operation"
        })
    }
    next();
}

module.exports = { checkRole, requireAdmin, requireSeller, isownerOrAdmin, requireCustomer };
