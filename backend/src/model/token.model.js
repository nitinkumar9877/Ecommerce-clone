const mongoose = require("mongoose");

const tokenSchema = new mongoose.Schema(
    {
        // Let MongoDB/Mongoose generate the ObjectId automatically.
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        deviceId: {
            type: String,
            required: true,
        },
        // Store a hash of the refresh token, not the raw token.
        refreshTokenHash: {
            type: String,
            required: true,
        },
        expiresAt: {
            type: Date,
            required: true,
        },
        userAgent: {
            type: String,
            default: null,
        },
        ipAddress: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

// One session record per user + device.
tokenSchema.index(
    { userId: 1, deviceId: 1 },
    { unique: true }
);

// MongoDB deletes expired records asynchronously.
tokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const tokenModel = mongoose.model("Token", tokenSchema);

module.exports = tokenModel;