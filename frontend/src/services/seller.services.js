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
    },
    getSellerOrders: async () => {
        const response = await api.get('/seller/order');
        return response.data;
    },
    getCancelledOrders: async () => {
        const response = await api.get('/seller/order/cancelled');
        return response.data;
    },
    confirmOrder: async (orderId) => {
        const response = await api.patch(`/seller/order/confirmed/${orderId}`);
        return response.data;
    },
    getOrderById: async (orderId) => {
        const response = await api.get(`/seller/order/${orderId}`);
        return response.data;
    },
    getCompletedOrders: async () => {
        const response = await api.get('/seller/order/completed');
        return response.data;
    },
    getPendingConfirmationOrders: async () => {
        const response = await api.get('/seller/order/pending-confirmation');
        return response.data;
    },
    completeProcessing: async (orderId) => {
        const response = await api.patch(`/seller/order/complete-processing-step/${orderId}`);
        return response.data;
    },
    updateOrderStatus: async (orderId, status) => {
        const response = await api.patch(`/seller/order/${orderId}/status`, { status });
        return response.data;
    },
    collectCodPayment: async (orderId) => {
        const response = await api.patch(`/seller/order/${orderId}/collect-cod-payment`);
        return response.data;
    },
    getAllReturnedOrders: async () => {
        const response = await api.get('/seller/order/returned');
        return response.data;
    },
    getCompletedDeliveries: async () => {
        const response = await api.get('/seller/order/get-complete-delivery');
        return response.data;
    }
};