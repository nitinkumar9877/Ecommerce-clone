const mongoose = require("mongoose");

const stripeWebhookEventSchema = new mongoose.Schema({
    stripeEventId: {
        type: String,
        required: true,
        unique: true
    },

    eventType: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["PROCESSING", "PROCESSED", "FAILED"],
        default: "PROCESSING"
    },

    processedAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

const StripeWebhookEventModel = mongoose.model("StripeWebhookEvent", stripeWebhookEventSchema);
module.exports = StripeWebhookEventModel;