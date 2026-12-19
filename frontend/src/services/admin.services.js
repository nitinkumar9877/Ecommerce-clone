import { api } from './api.service';

export const adminAPIs = {
    getAllSellers: async () => {
        const response = await api.get('/admin/get-all-sellers');
        return response.data;
    },
    getSellerById: async (id) => {
        const response = await api.get(`/admin/get-seller/${id}`);
        return response.data;
    },
    updateSellerApproval: async (id, approvalData) => {
        const response = await api.patch(`/admin/update-seller-approval/${id}`, approvalData);
        return response.data;
    },
};