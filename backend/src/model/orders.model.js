const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    orderNumber: {
        type: String,
        required: true,
        unique: true
    },

    products: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },
        seller: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        productName: String,
        quantity: Number,
        pricePerUnit: Number,
        subtotal: Number
    }],

    shippingAddress: {
        name: String,
        phoneNum: String,
        addressLine: String,
        city: String,
        state: String,
        pincode: String,
        country: String
    },

    totalAmount: {
        type: Number,
        required: true
    },

    paymentMethod: {
        type: String,
        enum: ["COD", "stripe"],
        required: true
    },

    paymentStatus: {
        type: String,
        enum: [
            "pending",
            "paid",
            "failed",
            "refunded"
        ],
        default: "pending"
    },

    orderStatus: {
        type: String,
        enum: [
            "placed",
            "confirmed",
            "processing",
            "shipped",
            "out_for_delivery",
            "delivered",
            "cancelled",
            "returned",
            "completed"
        ],
        default: "placed"
    },
    paymentIntentId: {
        type: String,
        default: null
    },
    paidAt: Date,
    deliveredAt: Date,
    cancelledAt: Date

}, { timestamps: true });

const OrderModel = mongoose.model("Order", orderSchema);
module.exports = OrderModel;