import { api } from './api.service';

export const bannerAPIs = {
    getAll: async () => {
        const response = await api.get('/banner/all-banners');
        return response.data;
    },
    get: async () => {
        const response = await api.get('/banner');
        return response.data;
    },
    post: async (bannerData) => {
        const response = await api.post('/banner/create-banner', bannerData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    },
    patch: async (id, bannerData) => {
        const response = await api.patch(`/banner/update-banner-content/${id}`, bannerData);
        return response.data;
    },
    patchImage: async (id, imageData) => {
        const response = await api.patch(`/banner/update-banner-image/${id}`, imageData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    },
    delete: async (id) => {
        const response = await api.delete(`/banner/delete-banner/${id}`);
        return response.data;
    }
};
