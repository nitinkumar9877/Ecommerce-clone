const mongoose = require("mongoose");

const idempotencyRequestSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        operation: {
            type: String,
            required: true
        },
        requestKey: {
            type: String,
            required: true
        },
        fingerprint: {
            type: String,
            required: true
        },
        status: {
            type: String,
            enum: ["IN_PROGRESS", "COMPLETED", "FAILED", "REQUIRES_RECONCILIATION"],
            default: "IN_PROGRESS"
        },
        response: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        reconciliationReason: {
            type: String,
            default: null
        },
        leaseExpiresAt: {
            type: Date,
            default: null
        },
        expiresAt: {
            type: Date,
            default: null
        },
        requestExpiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

idempotencyRequestSchema.index(
    { customerId: 1, operation: 1, requestKey: 1 },
    { unique: true }
);
idempotencyRequestSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);
idempotencyRequestSchema.index({ status: 1, requestExpiresAt: 1 });

module.exports = mongoose.model("IdempotencyRequest", idempotencyRequestSchema);
