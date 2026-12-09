import { api } from './api.service';

export const headerAPIs = {
    get: async () => {
        const response = await api.get('/header');
        return response.data;
    },
    update: async (formData) => {
        const response = await api.post('/header', formData);
        return response.data;
    },
};
