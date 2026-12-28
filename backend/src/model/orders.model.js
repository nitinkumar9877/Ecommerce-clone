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

    productName: {
        type: String,
        required: true
    },

    quantity: {
        type: Number,
        required: true,
        min: 1
    },

    pricePerUnit: {
        type: Number,
        required: true,
        min: 0
    },

    subtotal: {
        type: Number,
        required: true,
        min: 0
    },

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
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending"
    },

    orderStatus: {
        type: String,
        enum: [
            "pending_payment",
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

    stripeCheckoutSessionId: {
        type: String,
        default: null,
        index: true
    },

    currency: {
        type: String,
        default: "usd"
    },

    reservationExpiresAt: {
        type: Date,
        default: null
    },

    inventoryStatus: {
        type: String,
        enum: ["RESERVED", "COMMITTED", "RELEASED"],
        default: "RESERVED"
    },

    paidAt: Date,
    deliveredAt: Date,
    cancelledAt: Date

}, { timestamps: true });

orderSchema.virtual("products").get(function () {
    return [{
        product: this.product,
        seller: this.seller,
        productName: this.productName,
        quantity: this.quantity,
        pricePerUnit: this.pricePerUnit,
        subtotal: this.subtotal
    }];
});

orderSchema.set("toJSON", { virtuals: true });
orderSchema.set("toObject", { virtuals: true });

const OrderModel = mongoose.model("Order", orderSchema);

module.exports = OrderModel;