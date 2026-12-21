const { Router } = require('express');
const { validateAccessToken } = require('../../middleware/auth.middleware');
const { requireAdmin, requireSeller } = require('../../middleware/role.middleware');
const { createCategory,
    deleteCategory,
    getCategories,
    getOwnerFilterCategoryProducts,
    getFilterCategoryProducts
} = require('./category.controller.js');
const { validateCreateCategory, findCategory } = require('../../middleware/category.middleware.js');

const categoryRouter = Router();

categoryRouter.post(
    '/create-category',
    validateAccessToken,
    requireAdmin,
    validateCreateCategory,
    createCategory
);

categoryRouter.delete(
    '/delete-category/:id',
    validateAccessToken,
    requireAdmin,
    deleteCategory
);

categoryRouter.get('/', getCategories);

categoryRouter.get(
    "/all-product-by-category/:categoryId",
    validateAccessToken,
    requireSeller,
    findCategory,
    getOwnerFilterCategoryProducts
);
categoryRouter.get(
    "/product-by-category/:categoryId",
    findCategory,
    getFilterCategoryProducts
);

module.exports = categoryRouter;