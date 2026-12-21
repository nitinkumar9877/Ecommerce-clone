import { api } from './api.service';

export const productAPIs = {
    getAll: async () => {
        const response = await api.get('/products');
        return response.data;
    },
    create: async (productData) => {
        const response = await api.post('/products/create-product', productData);
        return response.data;
    },
    updateContent: async (id, productData) => {
        const response = await api.patch(`/products/${id}/update-product-content`, productData);
        return response.data;
    },
    updateImage: async (id, formData) => {
        const response = await api.patch(`/products/${id}/update-product-image`, formData);
        return response.data;
    },
    delete: async (id) => {
        const response = await api.delete(`/products/${id}/delete-product`);
        return response.data;
    },
    getProductById: async (id) => {
        const response = await api.get(`/products/${id}`);
        return response.data;
    }
};