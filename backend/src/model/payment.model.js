const mongoose = require("mongoose");
const paymentSchema = new mongoose.Schema({
    order: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true
    }],

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    provider: {
        type: String,
        default: "STRIPE"
    },

    stripeCustomerId: String,

    checkoutSessionId: {
        type: String,
        unique: true,
        sparse: true
    },

    checkoutParameters: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },

    paymentIntentId: {
        type: String,
        unique: true,
        sparse: true
    },

    amount: {
        type: Number,
        required: true
    },

    currency: {
        type: String,
        default: "usd"
    },

    status: {
        type: String,
        enum: [
            "CREATED",
            "PENDING",
            "SUCCEEDED",
            "FAILED",
            "REFUNDED",
            "PARTIALLY_REFUNDED"
        ],
        default: "CREATED"
    },

    attemptNumber: {
        type: Number,
        required: true,
        default: 1
    },

    idempotencyKey: {
        type: String,
        unique: true,
        sparse: true
    },

    refundedAmountMinor: {
        type: Number,
        default: 0
    },

    refundPendingAmountMinor: {
        type: Number,
        default: 0
    },

    failureReason: {
        type: String,
        default: null
    },

    paidAt: Date

}, { timestamps: true });

const PaymentModel = mongoose.model("Payment", paymentSchema);
module.exports = PaymentModel;