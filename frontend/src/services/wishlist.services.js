import { api } from './api.service';

export const serviceManage = {
    productAddOrRemoveFromWishlist: async (productId) => {
        if (!productId) {
            throw new Error("Product ID is required.");
        }
        const response = await api.post(
            `/wishlist/isProductInWishList/${encodeURIComponent(productId)}`
        );
        return response.data;
    },
    getAll: async () => {
        const response = await api.get('/wishlist/getAll');
        return response.data;
    },
};