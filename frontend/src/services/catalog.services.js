import { api } from './api.service';

export const categoryAPIs = {
    getAll: async () => {
        const response = await api.get('/categories');
        return response.data;
    },
    create: async (categoryData) => {
        const response = await api.post('/categories/create-category', categoryData);
        return response.data;
    },
    delete: async (id) => {
        const response = await api.delete(`/categories/delete-category/${id}`);
        return response.data;
    },
    AccountOwnerProductsAfterCategoryFilter : async (categoryId) => { // only for the seller account owner because it will return all products of that category even if they are inactive or active
        const response = await api.get(`/categories/all-product-by-category/${categoryId}`);
        return response.data;
    },
    ActiveProductsAfterCategoryFilter : async (categoryId) => { // anyone can use because it will return only active products of that category
        const response = await api.get(`/categories/product-by-category/${categoryId}`);
        return response.data;
    }
};