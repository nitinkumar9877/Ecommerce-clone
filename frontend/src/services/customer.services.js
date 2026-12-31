import { api } from './api.service';

const createIdempotencyKey = () => {
    if (typeof globalThis.crypto?.randomUUID === "function") {
        return globalThis.crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const customerAPIs = {
    createOrder: async (orderData) => {
        const response = await api.post('/customer/order/cod', orderData, {
            headers: { "X-Idempotency-Key": createIdempotencyKey() }
        });
        return response.data;
    },
    getCustomerOrders: async () => {
        const response = await api.get('/customer/order');
        return response.data;
    },
    getCustomerOrderByOrderId: async (orderId) => {
        const response = await api.get(`/customer/order/${orderId}`);
        return response.data;
    },
    cancelOrder: async (orderId) => {
        const response = await api.patch(`/customer/order/${orderId}/cancel`);
        return response.data;
    },
    allCancelOrders: async () => {
        const response = await api.get('/customer/order/cancelled');
        return response.data;
    },
    allCompletedOrders: async () => {
        const response = await api.get('/customer/order/completed');
        return response.data;
    },
    createOrderUsingStripe: async(orderData) =>{
        const response = await api.post('/customer/order/stripe-webhook/checkOut', orderData, {
            headers: { "X-Idempotency-Key": createIdempotencyKey() }
        });
        return response.data;
    }
};