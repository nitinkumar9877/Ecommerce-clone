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
};

export const productAPIs = {
    getAll: async () => {
        const response = await api.get('/products');
        return response.data;
    },
    create: async (productData) => {
        const response = await api.post('/products/create-product', productData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    },
};
