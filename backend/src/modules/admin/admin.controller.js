const mongoose = require("mongoose");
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
    if (
        req.user.role !== "admin" &&
        req.params.id !== req.user._id.toString()
    ) {
        return res.status(403).json({
            success: false,
            message: "Only administrators or the seller account owner can access this resource"
        });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid seller ID"
        });
    }

    try {
        const seller = await getSellerAccount(req.params.id);
        return res.status(200).json({
            success: true,
            seller
        });
    } catch (error) {
        return res.status(error.message === "Seller not found" ? 404 : 500).json({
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