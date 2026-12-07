import api from "@/app/services/api.service.js";

export const handleLogin = async (payload) => {
    try {
        const response = await api.post("/auth/login", payload, { withCredentials: true });
        if (!response.data.success) {
            return {
                success: false,
                message: response.data.message || "Login failed. Please try again."
            };
        };
        return response.data;
    } catch (error) {
        return {
            success: false,
            message: "An error occurred while logging in. Please try again."
        };
    }
}

export const getAuthStatus = async () => {
    try {
        const response = await api.get("user/me", { withCredentials: true });
        if (!response.data.success) {
            return { success: false, role: null };
        }
        return response.data;
    } catch (error) {
        // console.error("Error checking authentication status:", error);
        return { success: false, role: null };
    }
};