import { api } from './api.service';

export const sellerAPIs = {
    getById: async (id) => {
        const response = await api.get(`/seller/${id}`);
        return response.data;
    },
    getByIdForSellerAccountOwnerOrAdmin: async (id) => {
        const response = await api.get(`/seller/any/${id}`);
        return response.data;
    },
    getAllProductsOfSeller: async () => {
        const response = await api.get('/seller/products');
        return response.data;
    },
    toggleActivationOfProduct: async (id) => {
        const response = await api.patch(`/seller/product/toggal-activation/${id}`);
        return response.data;
    },
    getActiveProductsOfSeller: async (userId) => {
        const response = await api.get(`/seller/active-products/${userId}`);
        return response.data;
    }
};