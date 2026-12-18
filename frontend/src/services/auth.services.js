import { api } from './api.service';

export const authAPIs = {
    login: async (formData) => {
        const response = await api.post('/auth/login', formData);
        return response.data;
    },
    register: async (formData) => {
        const response = await api.post('/auth/register', formData);
        return response.data;
    },
    registerSeller: async (formData) => {
        const response = await api.post('/auth/register/seller', formData);
        return response.data;
    },
    registerAdmin: async (formData) => {
        const response = await api.post('/auth/register/admin', formData);
        return response.data;
    },
    logout: async () => {
        const response = await api.post('/auth/logout');
        return response.data;
    },
    refreshToken: async () => {
        const response = await api.post('/auth/gen-new-access-token');
        return response.data;
    },
    resetPassword: async (formData) => {
        const response = await api.post('/auth/reset-password', formData);
        return response.data;
    },
    user: async () => {
        const response = await api.get('/auth/me');
        return response.data;
    },
    sendOtp: async (email) => {
        const response = await api.post('/auth/send-otp', { email });
        return response.data;
    },
    verifyOtp: async ({ resetRequestId, otp }) => {
        const response = await api.post('/auth/verify-otp', { resetRequestId, otp });
        return response.data;
    },
    generateNewPassword: async ({ resetRequestId, newPassword }) => {
        const response = await api.post('/auth/generate-new-password', { resetRequestId, newPassword });
        return response.data;
    }
};


// http://localhost:2222/api/auth/send-otp
// http://localhost:2222/api/auth/verify-otp
// http://localhost:2222/api/auth/generate-new-password