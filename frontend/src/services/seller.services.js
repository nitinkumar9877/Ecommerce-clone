import { api } from './api.service';

export const sellerAPIs = {
    getAll: async () => {
        const response = await api.get('/admin/get-all-sellers');
        return response.data;
    },
    getAnyById: async (id) => {
        const response = await api.get(`/seller/any/${id}`);
        return response.data;
    },
    getApprovedById: async (id) => {
        const response = await api.get(`/seller/${id}`);
        return response.data;
    },
    toggleApproval: async (id) => {
        const response = await api.patch(`/admin/update-seller-approval/${id}`, {});
        return response.data;
    },
};
