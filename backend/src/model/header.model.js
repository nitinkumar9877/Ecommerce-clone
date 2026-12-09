const mongoose = require("mongoose");

const internalPath = {
    type: String,
    required: true,
    trim: true,
    match: [/^\/(?!\/)[\w\-\/]*$/, "Must be an internal path like /shop"],
};

const navLinkSchema = new mongoose.Schema(
    {
        label: { type: String, required: true, trim: true, maxlength: 30 },
        path: internalPath,
        order: { type: Number, default: 0, min: 0 },
        isVisible: { type: Boolean, default: true },
    },
    { _id: false }
);

const authLinkSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            enum: ["login", "registerCustomer", "registerSeller"],
            required: true,
        },
        label: { type: String, required: true, trim: true, maxlength: 30 },
        path: internalPath,
    },
    { _id: false }
);

const headerSchema = new mongoose.Schema(
    {
        singletonKey: { type: String, default: "main", unique: true, immutable: true },
        logo: {
            url: { type: String, required: true },
            fileId: { type: String, required: true },
        },
        searchPlaceholder: {
            type: String,
            trim: true,
            maxlength: 50,
            default: "Search products...",
        },
        navLinks: {
            type: [navLinkSchema],
            validate: [
                (arr) => arr.length >= 2 && arr.length <= 5,
                "Nav links must be between 2 and 5",
            ],
        },
        registerLabel: { type: String, trim: true, maxlength: 20, default: "Register" },
        authLinks: {
            type: [authLinkSchema],
            validate: [
                (arr) => arr.length === 3 && new Set(arr.map((l) => l.key)).size === 3,
                "Exactly 3 auth links required, one for each key",
            ],
        },
    },
    { timestamps: true }
);

const HeaderModel = mongoose.model("Header", headerSchema);
module.exports = HeaderModel;