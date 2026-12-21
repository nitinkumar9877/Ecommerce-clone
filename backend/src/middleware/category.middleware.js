const mongoose = require("mongoose");
const CategoryModel = require("../model/Category.model.js");
const { createCategorySchema } = require("../modules/category/category.validation.js");

const validateCreateCategory = (req, res, next) => {
    const { error } = createCategorySchema.validate(req.body);
    if (error) {
        return res.status(400).json({
            success: false,
            message: "Validation error",
            error: error.details[0].message
        });
    }
    next();
};

const findCategory = async (req, res, next) => {
    const id = req.params.categoryId;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid category ID"
        });
    }

    try {
        const category = await CategoryModel.findById(id);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }
        req.category = category;
        return next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to find the category",
            error: error.message
        });
    }
}

module.exports = { validateCreateCategory, findCategory };