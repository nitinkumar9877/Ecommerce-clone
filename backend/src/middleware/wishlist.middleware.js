const userModel = require("../model/user.model.js");

const checkWishlistProductEligibility = async (req, res, next) => {
    try {
        if (!req.product.isActive) {
            return res.status(403).json({
                success: false,
                message: "This product is not active."
            });
        }

        const seller = await userModel.findOne({
            _id: req.product.seller,
            role: "seller",
            isActive: true,
            isApproved: true
        }).select("_id");

        if (!seller) {
            return res.status(403).json({
                success: false,
                message: "The product's seller must be approved and active."
            });
        }

        next();
    } catch (error) {
        console.error("Wishlist product eligibility check failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to verify product eligibility."
        });
    }
};

module.exports = { checkWishlistProductEligibility };