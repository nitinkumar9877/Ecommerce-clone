const mongoose = require("mongoose");

const userSchema = mongoose.Schema({
    name: {
        type: String,
        minlength: 3,
        require: true,
        maxLength: 100,
        trim: true
    },
    username: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        minlength: 3,
        maxlength: 100
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        minlength: 5
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ["customer", "seller", "admin"],
        default: "customer"
    },
    phoneNum: {
        type: String,
        required: true,
        minLength: 10,
        maxLength: 10,
        unique: true,
        match: /^[0-9]{10}$/
    },
    isActive: {
        type: Boolean,
        default: false
    },
    isApproved: {
        type: Boolean,
        default: false
    },
    stripeAccountId: {
        type: String,
        default: null
    },
    stripeAccountStatus: {
        type: String,
        enum: [
            "NOT_CONNECTED",
            "PENDING",
            "ACTIVE",
            "RESTRICTED"
        ],
        default: "NOT_CONNECTED"
    }
}, { timestamps: true });

const userModel = mongoose.model("User", userSchema);
module.exports = userModel;