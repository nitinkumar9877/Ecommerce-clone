"use client"
import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";

import { tokenManager } from "@/services/token-manager";
import { authAPIs } from "@/services/auth.services";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [authStatus, setAuthStatus] = useState("Loading");
    const setSession = useCallback((accessToken, userData) => {
        tokenManager.setToken(accessToken);
        setUser(userData);
        setAuthStatus("authenticated");
    }, []);

    const clearSession = useCallback(() => {
        tokenManager.clearToken();
        setUser(null);
    }, []);

    const login = useCallback(async (formData) => {
        const response = await authAPIs.login(formData);
        if (!response.success) {
            throw new Error("fail to logout");
        };
        const { accessToken, user } = response.data;
        setSession(accessToken, user);
        return user;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authAPIs.logout();
        } catch (error) {
            throw new Error("Fail to do login")
        } finally {
            clearSession();
        }
    }, [])

    useEffect(() => {
        let active = true;
        const restoreUser = async () => {
            try {
                const response = await authAPIs.refreshToken();
                if (!active) return;
                const { accessToken, user } = response.data;
                setSession(accessToken, user);

            } catch (error) {
                if (!active) return;
                clearSession();
            }
        };
        restoreUser();
        return () => {
            active = false;
        };
    }, [setSession, clearSession]);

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
            "useAuth must be used inside AuthProvider"
        );
    }
    return context;
}