let accessToken = null;
export const tokenManager = {
    getToken() {
        return accessToken;
    },
    setToken(token) {
        if (typeof token !== "string" || !token.trim()) {
            throw new Error("Invalid access token.");
        }
        accessToken = token;
    },
    clearToken() {
        accessToken = null;
    }
};