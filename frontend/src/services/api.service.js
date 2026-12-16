import axios from "axios";
import { tokenManager } from "./token-manager";

// Prevent multiple refresh requests from running simultaneously.
let refreshPromise = null;

// Your backend API URL.
const API_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    "https://ecommerce-clone-24oo.onrender.com/api/";

const BASE_URL = API_URL.endsWith("/")
    ? API_URL
    : `${API_URL}/`;

// Create one Axios instance for the application.
export const api = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
});

// Endpoints that don't require an access token.
const shouldSkipAccessToken = (url = "") => {
    const excludedEndpoints = [
        "/auth/login",
        "/auth/register",
        "/auth/register/seller",
        "/auth/register/admin",
        "/auth/gen-new-access-token",
    ];

    return excludedEndpoints.some((endpoint) =>
        url.includes(endpoint)
    );
};

// Endpoints that must not trigger token refreshing.
const shouldSkipRefresh = (url = "") => {
    const excludedEndpoints = [
        "/auth/login",
        "/auth/register",
        "/auth/register/seller",
        "/auth/register/admin",
        "/auth/logout",
        "/auth/gen-new-access-token",
    ];

    return excludedEndpoints.some((endpoint) =>
        url.includes(endpoint)
    );
};

// Notify AuthContext when the session expires.
const notifyWhenSessionExpire = () => {
    tokenManager.clearToken();

    if (typeof window !== "undefined") {
        window.dispatchEvent(
            new Event("auth:session-expired")
        );
    }
};

// Request interceptor.
// Attach the access token to the Authorization header.
api.interceptors.request.use(
    (config) => {
        const accessToken = tokenManager.getToken();

        if (
            accessToken &&
            !shouldSkipAccessToken(config.url)
        ) {
            config.headers = config.headers || {};

            config.headers.Authorization =
                `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor.
// Automatically refresh an expired access token.
api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        // Only handle unauthorized requests.
        if (
            error.response?.status !== 401 ||
            !originalRequest
        ) {
            return Promise.reject(error);
        }

        // Don't refresh login, registration, logout, etc.
        if (shouldSkipRefresh(originalRequest.url)) {
            return Promise.reject(error);
        }

        // Prevent infinite retry loops.
        if (originalRequest._retry) {
            notifyWhenSessionExpire();

            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            // If another request is already refreshing,
            // wait for the same promise.
            if (!refreshPromise) {
                refreshPromise = axios
                    .post(
                        `${BASE_URL}auth/gen-new-access-token`,
                        {},
                        {
                            withCredentials: true,
                            headers: {
                                "Content-Type": "application/json",
                            },
                        }
                    )
                    .then((response) => {
                        const payload =
                            response.data?.data ??
                            response.data;

                        const newAccessToken =
                            payload?.accessToken;

                        if (!newAccessToken) {
                            throw new Error(
                                "New access token not received."
                            );
                        }

                        // Save the new access token in memory.
                        tokenManager.setToken(newAccessToken);

                        return newAccessToken;
                    })
                    .catch((refreshError) => {
                        notifyWhenSessionExpire();

                        throw refreshError;
                    })
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            // Wait for the refresh operation.
            const newAccessToken = await refreshPromise;

            // Attach the new access token.
            originalRequest.headers =
                originalRequest.headers || {};

            originalRequest.headers.Authorization =
                `Bearer ${newAccessToken}`;

            // Retry the original API request.
            return api(originalRequest);

        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    }
);
