"use client";
import { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef, } from "react";

import { tokenManager } from "@/services/token-manager";
import { authAPIs } from "@/services/auth.services";

const AuthContext = createContext(null);

// Normalize Axios response bodies.
// authAPIs already returns response.data.
const getPayload = (response) => {
    const body = response?.data ?? response ?? {};
    return body.data ?? body;
};

const getUser = (payload) => {
    const user = payload?.user ?? payload?.userData;
    if (user) return user;

    return payload?.role && (payload?._id || payload?.id)
        ? payload
        : null;
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [authStatus, setAuthStatus] = useState("loading");
    // Prevent an old session restoration request
    // from overwriting a newer login/logout operation.
    const authVersion = useRef(0);

    // Save user and access token.
    const setSession = useCallback(
        (accessToken, userData) => {
            if (!accessToken || !userData) {
                throw new Error(
                    "Invalid authentication session."
                );
            }
            authVersion.current += 1;
            tokenManager.setToken(accessToken);
            setUser(userData);
            setAuthStatus("authenticated");
        },
        []
    );

    // Clear the local session.
    const clearSession = useCallback(() => {
        authVersion.current += 1;
        tokenManager.clearToken();
        setUser(null);
        setAuthStatus("unauthenticated");
    }, []);

    // LOGIN
    const login = useCallback(async (formData) => {
        const currentVersion = ++authVersion.current;
        if (!user) {
            tokenManager.clearToken();
            setAuthStatus("unauthenticated");
        }
        let response;
        try {
            response = await authAPIs.login(formData);
        } catch (error) {
            if (currentVersion === authVersion.current && !user) {
                setAuthStatus("unauthenticated");
            }
            throw error;
        }
        if (currentVersion !== authVersion.current) {
            return null;
        }
        const payload = getPayload(response);

        if (payload.success === false) {
            throw new Error(
                payload.message || "Login failed."
            );
        }
        const accessToken = payload.accessToken;
        if (!accessToken) {
            throw new Error(
                "Access token was not received."
            );
        }

        // Store token before requesting user details.
        tokenManager.setToken(accessToken);
        let userData = getUser(payload);

        // If login doesn't return user information,
        // fetch it using the newly received access token.
        if (!userData) {
            try {
                const userResponse = await authAPIs.user();
                userData = getUser(getPayload(userResponse));
            } catch (error) {
                if (tokenManager.getToken() === accessToken) {
                    tokenManager.clearToken();
                }
                throw error;
            }
        }
        if (!userData) {
            if (tokenManager.getToken() === accessToken) {
                tokenManager.clearToken();
            }
            throw new Error("User details were not returned.");
        }
        if (currentVersion !== authVersion.current) {
            if (tokenManager.getToken() === accessToken) {
                tokenManager.clearToken();
            }
            return null;
        }
        setSession(accessToken, userData);
        return userData;
    }, [setSession, user]);

    // LOGOUT
    const logout = useCallback(async () => {
        ++authVersion.current;
        try {
            await authAPIs.logout();
        } finally {
            // Clear local authentication even if
            // the logout request fails.
            clearSession();
        }
    }, [clearSession]);

    // RESTORE SESSION AFTER BROWSER REFRESH
    useEffect(() => {
        let active = true;
        const currentVersion = authVersion.current;
        const restoreSession = async () => {
            try {
                const response = await authAPIs.refreshToken();
                if (
                    !active ||
                    currentVersion !== authVersion.current
                ) {
                    return;
                }
                const payload = getPayload(response);
                if (payload.success === false) {
                    throw new Error(
                        "Session restoration failed."
                    );
                }
                const accessToken = payload.accessToken;
                if (!accessToken) {
                    throw new Error(
                        "Access token not received."
                    );
                }

                // Save token before requesting user details.
                tokenManager.setToken(accessToken);
                let userData = getUser(payload);
                // Some backends return only accessToken
                // from the refresh endpoint.
                if (!userData) {
                    const userResponse =
                        await authAPIs.user();
                    const userPayload =
                        getPayload(userResponse);
                    userData = getUser(userPayload);
                }
                if (!userData) {
                    throw new Error("User details were not returned.");
                }
                if (
                    !active ||
                    currentVersion !== authVersion.current
                ) {
                    if (tokenManager.getToken() === accessToken) {
                        tokenManager.clearToken();
                    }
                    return;
                }
                setSession(accessToken, userData);
            } catch {
                if (
                    !active ||
                    currentVersion !== authVersion.current
                ) {
                    return;
                }
                clearSession();
            }
        };
        restoreSession();
        return () => {
            active = false;
        };
    }, [setSession, clearSession]);

    // Listen for session expiration from Axios interceptor.
    useEffect(() => {
        const handleSessionExpired = () => {
            clearSession();
        };
        window.addEventListener(
            "auth:session-expired",
            handleSessionExpired
        );

        return () => {
            window.removeEventListener(
                "auth:session-expired",
                handleSessionExpired
            );
        };

    }, [clearSession]);

    const contextValue = useMemo(() => ({
        user, authStatus,
        isAuthenticated: authStatus === "authenticated",
        login, logout, setSession, clearSession
    }), [user, authStatus, login, logout, setSession, clearSession]);

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider."
        );
    }
    return context;
}