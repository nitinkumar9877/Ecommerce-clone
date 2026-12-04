import api from '../api.service.js';
export const getHeader = async () => {
    try {
        const response = await api.get("header");

        if (!response.data.success) {
            throw new Error("Failed to fetch header");
        }
        return response.data;

    } catch (error) {
        console.error("Error fetching header:", {
            message: error.message,
            url: error.config?.url,
            status: error.response?.status,
            response: error.response?.data,
            code: error.code,
        });

        throw error;
    }
};