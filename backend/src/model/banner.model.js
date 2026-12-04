const mongoose = require("mongoose");
const bannerSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        image: {
            url: {
                type: String,
                required: true,
            },
            fileId: {
                type: String,
                required: true,
            },
        },

        buttonText: {
            type: String,
            default: "Shop Now",
        },

        buttonLink: {
            type: String,
            default: "/products",
        },

        status: {
            type: String,
            enum: ["draft", "published"],
            default: "draft",
        },
    },
    { timestamps: true }
);

const BannerModel = mongoose.model("Banner", bannerSchema);

module.exports = BannerModel;