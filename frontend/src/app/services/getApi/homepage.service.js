import api from '../api.service.js';
export const getBanner = async () => {
    try {
        const response = await api.get("banner");

        if (!response.data.success) {
            throw new Error("Failed to fetch banner");
        }
        console.log("Banner data fetched successfully:", response.data);
        return response.data;

    } catch (error) {
        console.error("Error fetching banner:", {
            message: error.message,
            url: error.config?.url,
            status: error.response?.status,
            response: error.response?.data,
            code: error.code,
        });

        throw error;
    }
}