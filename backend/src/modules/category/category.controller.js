const { uploadCategory,
    deleteCategoryByIdService,
    getALLCategoryService,
    filterByCategory,
    filterProductOwner
} = require("./category.services.js");

const createCategory = async (req, res) => {
    try {
        const response = await uploadCategory(req);
        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            data: response
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error creating category",
            error: error.message
        });
    }
};

const deleteCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        await deleteCategoryByIdService(categoryId);
        return res.status(200).json({
            success: true,
            message: "Category deleted successfully"
        });
    } catch (error) {
        return res.status(error.message === "Category not found" ? 404 : 500).json({
            success: false,
            message: "Error deleting category",
            error: error.message
        });
    }
};

const getCategories = async (req, res) => {
    try {
        const categories = await getALLCategoryService();;
        return res.status(200).json({
            success: true,
            message: "Categories fetched successfully",
            data: categories
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching categories",
            error: error.message
        });
    }
};

const getOwnerFilterCategoryProducts = async (req, res) => {
    try {
        const categoryId = req.category._id;
        const seller = req.user;
        const products = await filterByCategory(categoryId, { seller: seller._id });
        return res.status(200).json({
            success: true,
            message: "Successfully get filter products by category",
            products
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Fail to get filter products by category",
            error: error.message
        })
    }
}

const getFilterCategoryProducts = async (req, res) => {
    try {
        const categoryId = req.category._id;
        const products = await filterByCategory(categoryId, { isActive: true });
        return res.status(200).json({
            success: true,
            message: "Successfully get filter products by category",
            products
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Fail to get filter products by category",
            error: error.message
        })
    }
}
module.exports = { createCategory, deleteCategory, getCategories, getOwnerFilterCategoryProducts, getFilterCategoryProducts };