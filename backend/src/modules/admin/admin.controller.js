const userModel = require("../../model/user.model");
const { getSellerAccount, setIsApproved } = require("./admin.service");

const getAllSellers = async (req, res) => {
    try {
        const sellers = await userModel.find({ role: "seller" });
        res.status(200).json({ success: true, sellers });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

const getSellerById = async (req, res) => {
    try {
        let result;
        const seller = await getSellerAccount(req.params.id);
        if (seller._id.toString() === req.user._id.toString() || req.user.role === "admin") {
            result = seller;
        } else {
            throw new Error("You are not authorized to access this seller's information");
        }
        res.status(200).json({
            success: true,
            seller: result
        });
    } catch (error) {
        res.status(error.message === "Seller not found" ? 404 : 500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

const isApprovedSeller = async (req, res) => {
    try {
        const seller = await getSellerAccount(req.params.id);
        const response = await setIsApproved(seller);
        return res.status(200).json({
            success: true,
            message: "Seller approval status updated successfully",
            seller: response
        });
    }
    catch (error) {
        res.status(error.message === "Seller not found" ? 404 : 500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

module.exports = { getAllSellers, getSellerById, isApprovedSeller };