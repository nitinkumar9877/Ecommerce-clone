import { api } from './api.service';
import {
    clearCheckoutIdempotencyKey,
    clearCheckoutIdempotencyKeyByValue,
    getCheckoutIdempotencyKey
} from '@/utils/idempotency.utils';

const pendingStripeIdempotencyKey = 'shopsphere-pending-stripe-idempotency-key';

const createCheckout = async (path, operation, orderData) => {
    const idempotencyKey = await getCheckoutIdempotencyKey(operation, orderData);
    if (operation === 'stripe') {
        try {
            window.sessionStorage.setItem(pendingStripeIdempotencyKey, idempotencyKey);
        } catch {
            // Checkout can proceed; the keyed request itself remains persisted when available.
        }
    }
    try {
        const response = await api.post(path, orderData, {
            headers: { "X-Idempotency-Key": idempotencyKey }
        });
        if (response.data?.success === true && operation === 'cod') {
            await clearCheckoutIdempotencyKey(operation, orderData, idempotencyKey);
        }
        return response.data;
    } catch (error) {
        if (error.response?.status === 422) {
            await clearCheckoutIdempotencyKey(operation, orderData, idempotencyKey);
        }
        throw error;
    }
};

export const customerAPIs = {
    createOrder: (orderData) => createCheckout(
        '/customer/order/cod',
        'cod',
        orderData
    ),
    getCustomerOrders: async () => {
        const response = await api.get('/customer/order');
        return response.data;
    },
    getCustomerOrderByOrderId: async (orderId) => {
        const response = await api.get(`/customer/order/${orderId}`);
        return response.data;
    },
    getStripeCheckoutStatus: async (sessionId) => {
        const response = await api.get('/customer/order/stripe-webhook/status', {
            params: { session_id: sessionId }
        });
        return response.data;
    },
    clearPendingStripeIdempotencyKey: async () => {
        try {
            const key = window.sessionStorage.getItem(pendingStripeIdempotencyKey);
            clearCheckoutIdempotencyKeyByValue('stripe', key);
            window.sessionStorage.removeItem(pendingStripeIdempotencyKey);
        } catch {
            // A missing browser session does not block the order return flow.
        }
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
    createOrderUsingStripe: (orderData) => createCheckout(
        '/customer/order/stripe-webhook/checkOut',
        'stripe',
        orderData
    )
};