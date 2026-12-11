const { Router } = require('express');
const { validateAccessToken } = require('../../middleware/auth.middleware');
const { requireAdmin } = require('../../middleware/role.middleware');
const { createCategory, deleteCategory ,getCategories} = require('./category.controller.js');
const { validateCreateCategory } = require('./category.middleware.js');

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

module.exports = categoryRouter;