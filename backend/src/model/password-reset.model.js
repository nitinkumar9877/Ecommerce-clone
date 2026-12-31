const mongoose = require("mongoose");

const passwordResetSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        method: { type: String, enum: ["otp", "email-link"], required: true },
        otpHash: { type: String, default: null },
        isOtpVerified: { type: Boolean, default: false },
        resetRequestId: { type: String, required: true, unique: true, index: true },
        attempts: { type: Number, default: 0, max: 5 },
        expiresAt: { type: Date, required: true },
        consumedAt: { type: Date, default: null },
        deviceToken: { type: String, default: null },
        deviceType: { type: String, default: null },
        deviceIP: { type: String, default: null },
        resendAvailableAt: { type: Date, default: null },
        deliveryStatus: {
            type: String,
            enum: ["PENDING", "DELIVERED", "FAILED"],
            default: "PENDING"
        }
    },
    { timestamps: true }
);
passwordResetSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);
passwordResetSchema.index(
    { userId: 1, deviceToken: 1 },
    { unique: true, sparse: true }
);

const PasswordForgetModel = mongoose.model("PasswordReset", passwordResetSchema);
module.exports = PasswordForgetModel;