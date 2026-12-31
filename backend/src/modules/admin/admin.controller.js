const mongoose = require("mongoose");
const { z } = require("zod");
const userModel = require("../../model/user.model");
const OrderModel = require("../../model/orders.model");
const { getSellerAccount, setIsApproved } = require("./admin.service");
const {
    refundService,
    reconcileRefundService
} = require("../customer/order/payment/refund.services.js");
const { reconcileCheckoutService } = require("../customer/order/payment/payment.services.js");

const adminRefundSchema = z.object({
    amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
    cancelOrder: z.boolean().optional().default(false),
    reason: z.string().trim().max(500).optional()
}).strict();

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

const createOrderRefund = async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
        return res.status(400).json({ success: false, message: "Invalid order ID" });
    }
    const parsed = adminRefundSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid refund request",
            errors: parsed.error.issues
        });
    }
    try {
        const order = await OrderModel.findById(req.params.orderId);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        const result = await refundService(req.user, order, parsed.data);
        return res.status(result.pending ? 202 : 200).json(result);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500 ? "Refund request failed" : error.message,
            ...(error.code && { code: error.code })
        });
    }
};

const reconcileOrderRefund = async (req, res) => {
    try {
        const result = await reconcileRefundService(req.params.refundId);
        return res.status(result.pending ? 202 : 200).json(result);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500 ? "Refund reconciliation failed" : error.message,
            ...(error.code && { code: error.code })
        });
    }
};

const reconcileOrderPayment = async (req, res) => {
    try {
        const result = await reconcileCheckoutService(req.params.paymentId);
        return res.status(200).json(result);
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500 ? "Payment reconciliation failed" : error.message,
            ...(error.code && { code: error.code })
        });
    }
};

module.exports = {
    getAllSellers,
    getSellerById,
    isApprovedSeller,
    createOrderRefund,
    reconcileOrderRefund,
    reconcileOrderPayment
};