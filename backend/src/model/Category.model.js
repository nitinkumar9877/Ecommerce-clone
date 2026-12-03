const mongoose = require("mongoose");
const categorySchema = mongoose.Schema({
    categoryType: {
        type: String,
        unique: true,
        require: true,
        trim: true
    },
    description: {
        type: String,
        default: ""
    },
    isApprove:{
        type:Boolean,
        default:true
    }

}, { timestamps: true });

const CategoryModel = mongoose.model("Category", categorySchema);
module.exports = CategoryModel;