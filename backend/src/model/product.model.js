const mongoose = require("mongoose")

const productSchema = new mongoose.Schema(
    {
        productName: {
            type: String,
            required: [true, "Product name is required"],
            trim: true,
            minlength: [3, "Name must be at least 3 characters"],
            maxlength: [150, "Name cannot exceed 150 characters"]
        },

        description: {
            type: String,
            required: [true, "Product description is required"],
            trim: true,
            maxlength: [5000, "Description cannot exceed 5000 characters"]
        },

        price: {
            type: Number,
            required: [true, "Product price is required"],
            min: [0, "Price cannot be negative"]
        },

        stock: {
            type: Number,
            required: true,
            default: 0,
            min: [0, "Stock cannot be negative"],
            validate: {
                validator: Number.isInteger,
                message: "Stock must be a whole number"
            }
        },

        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: [true, "Category is required"]
        },

        seller: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Seller is required"]
        },
        images: {
            type: [
                {
                    url: {
                        type: String,
                        required: true
                    },
                    fileId: {
                        type: String,
                        required: true
                    }
                }
            ],
            required: true,
            validate: {
                validator: function (images) {
                    return images.length >= 1 && images.length <= 5;
                },
                message: "Product must have between 1 and 5 images"
            }
        },

        isActive: {
            type: Boolean,
            default: true
        }
},{timestamps: true});

const ProductModel = mongoose.model("Product", productSchema);
module.exports = ProductModel;
