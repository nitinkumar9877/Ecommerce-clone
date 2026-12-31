const mongoose = require("mongoose");
const refundSchema = new mongoose.Schema({
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true
    },

    payment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Payment",
        required: true
    },

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    stripeRefundId: {
        type: String,
        unique: true,
        sparse: true
    },

    paymentIntentId: {
        type: String,
        required: true
    },

    amountMinor: {
        type: Number,
        required: true,
        min: 1
    },

    currency: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: [
            "REQUESTED",
            "PENDING",
            "SUCCEEDED",
            "FAILED",
            "CANCELED"
        ],
        default: "REQUESTED"
    },

    reason: String,

    cancelOrder: {
        type: Boolean,
        default: false
    },

    idempotencyKey: {
        type: String,
        required: true,
        unique: true
    },

    reconciliationReason: {
        type: String,
        default: null
    },

    failureReason: {
        type: String,
        default: null
    },

    processedAt: {
        type: Date,
        default: null
    }

}, { timestamps: true });

refundSchema.index({ order: 1, status: 1 });
refundSchema.index({ payment: 1, status: 1 });

const RefundModel = mongoose.model("Refund", refundSchema);
module.exports = RefundModel;