import axios from 'axios';
import { tokenManager } from "./token-manager";

const API_URL = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://ecommerce-clone-24oo.onrender.com/api/';
    if (!baseUrl.endsWith('/')) {
        baseUrl += '/';
    }
    return baseUrl;
};

export const api = axios.create({
    baseURL: API_URL(),
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Attach access token to every protected request.
api.interceptors.request.use(
    (config) => {
        const accessToken = tokenManager.getToken();
        if (accessToken) {
            config.headers.Authorization =
                `Bearer ${accessToken}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);