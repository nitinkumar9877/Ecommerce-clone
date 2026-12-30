import { api } from './api.service';

export const customerAPIs = {
    createOrder: async (orderData) => {
        const response = await api.post('/customer/order/cod', orderData);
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
        const response = await api.post('/customer/order/stripe-webhook/checkOut', orderData);
        return response.data;
    }
};