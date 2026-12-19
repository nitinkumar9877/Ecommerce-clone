const CategoryModel = require("../../model/Category.model");
const ProductModel = require("../../model/product.model.js");

const uploadCategory = async (req) => {
    try {
        const { categoryType, description } = req.body;
        const newCategory = await CategoryModel.create({
            categoryType,
            description,
            isApprove: true,
        });
        return newCategory;
    } catch (error) {
        throw error;
    }
};

const deleteCategoryByIdService = async (categoryId) => {
    try {
        const deletedCategory = await CategoryModel.findByIdAndDelete(categoryId);
        if (!deletedCategory) {
            throw new Error("Category not found");
        }
        return deletedCategory;
    } catch (error) {
        throw error;
    }
};

const getALLCategoryService = async () => {
    try {
        const categories = await CategoryModel.find();
        return categories;
    } catch (error) {
        throw error;
    }
};

const filterByCategory = async (categoryId, filters = {}) => {
    return ProductModel.find({ ...filters, category: categoryId });
};

module.exports = {
    uploadCategory,
    deleteCategoryByIdService,
    getALLCategoryService,
    filterByCategory
};