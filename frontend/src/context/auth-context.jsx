"use client";
import { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef, } from "react";

import { tokenManager } from "@/services/token-manager";
import { authAPIs } from "@/services/auth.services";
import { serviceManage } from "@/services/wishlist.services";
import { productAPIs } from "@/services/product.services";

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

const isCompleteUser = (user) => Boolean(
    user?._id &&
    user?.role &&
    typeof user?.isActive === "boolean" &&
    (user.role !== "seller" || typeof user.isApproved === "boolean")
);

const getCompleteUser = async (payload) => {
    const user = getUser(payload);
    if (isCompleteUser(user)) return user;

    const response = await authAPIs.user();
    const detailedUser = getUser(getPayload(response));
    if (!isCompleteUser(detailedUser)) {
        throw new Error("Complete user details were not returned.");
    }
    return detailedUser;
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [authStatus, setAuthStatus] = useState("loading");
    const [wishlistProducts, setWishlistProducts] = useState([]);
    const [wishlistLoading, setWishlistLoading] = useState(false);
    const [wishlistLoaded, setWishlistLoaded] = useState(false);
    const [wishlistError, setWishlistError] = useState("");
    const wishlistMutations = useRef(new Set());
    const [cartItems, setCartItems] = useState([]);
    const [cartOwnerId, setCartOwnerId] = useState(null);
    const [cartLoading, setCartLoading] = useState(true);
    const [cartError, setCartError] = useState("");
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
            setWishlistProducts([]);
            setWishlistLoaded(false);
            setWishlistError("");
            setCartItems([]);
            setCartOwnerId(null);
            setCartLoading(true);
            setCartError("");
        },
        []
    );

    // Clear the local session.
    const clearSession = useCallback(() => {
        authVersion.current += 1;
        tokenManager.clearToken();
        setUser(null);
        setAuthStatus("unauthenticated");
        setWishlistProducts([]);
        setWishlistLoading(false);
        setWishlistLoaded(true);
        setWishlistError("");
        setCartItems([]);
        setCartOwnerId(null);
        setCartLoading(false);
        setCartError("");
    }, []);

    const refreshWishlist = useCallback(async () => {
        if (authStatus !== "authenticated" || user?.role !== "customer") {
            setWishlistProducts([]);
            setWishlistLoaded(true);
            setWishlistError("");
            return [];
        }

        const requestVersion = authVersion.current;
        setWishlistLoading(true);
        setWishlistLoaded(false);
        setWishlistError("");
        try {
            const response = await serviceManage.getAll();
            if (!Array.isArray(response?.products)) {
                throw new Error("Wishlist response was invalid.");
            }
            if (requestVersion !== authVersion.current) return [];
            setWishlistProducts(response.products);
            setWishlistLoaded(true);
            return response.products;
        } catch (error) {
            if (requestVersion !== authVersion.current) return [];
            const message = error.response?.data?.message || error.message || "Unable to load your wishlist.";
            setWishlistError(message);
            throw error;
        } finally {
            if (requestVersion === authVersion.current) setWishlistLoading(false);
        }
    }, [authStatus, user?.role]);

    const toggleWishlist = useCallback(async (product) => {
        if (authStatus !== "authenticated" || user?.role !== "customer") {
            throw new Error("Sign in with a customer account to use your wishlist.");
        }
        const productId = product?._id || product?.id;
        if (!productId) {
            throw new Error("A valid product is required.");
        }
        if (wishlistMutations.current.has(String(productId))) {
            throw new Error("This wishlist update is already in progress.");
        }
        wishlistMutations.current.add(String(productId));

        const existing = wishlistProducts.some((item) => String(item._id) === String(productId));
        try {
            const response = await serviceManage.productAddOrRemoveFromWishlist(productId);
            setWishlistProducts((current) => (
                existing
                    ? current.filter((item) => String(item._id) !== String(productId))
                    : [product, ...current]
            ));
            setWishlistLoaded(true);
            setWishlistError("");
            return response;
        } finally {
            wishlistMutations.current.delete(String(productId));
        }
    }, [authStatus, user?.role, wishlistProducts]);

    const addToCart = useCallback((product, quantity = 1) => {
        if (authStatus !== "authenticated" || user?.role !== "customer") {
            throw new Error("Sign in with a customer account to buy products.");
        }
        const productId = product?._id || product?.id;
        const stock = Number(product?.stock);
        if (!productId || !Number.isInteger(quantity) || quantity < 1) {
            throw new Error("A valid product quantity is required.");
        }
        if (!Number.isFinite(stock) || stock < quantity) {
            throw new Error("This product is currently out of stock.");
        }

        const existing = cartItems.find((item) => String(item.product._id) === String(productId));
        if (existing && existing.quantity + quantity > stock) {
            throw new Error("There is not enough stock for that quantity.");
        }
        setCartItems((current) => {
            const currentItem = current.find((item) => String(item.product._id) === String(productId));
            if (currentItem) {
                return current.map((item) => (
                    String(item.product._id) === String(productId)
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                ));
            }
            return [{ product, quantity }, ...current];
        });
        setCartError("");
    }, [authStatus, user?.role, cartItems]);

    const updateCartQuantity = useCallback((productId, quantity) => {
        const item = cartItems.find((cartItem) => String(cartItem.product._id) === String(productId));
        if (!item || !Number.isInteger(quantity) || quantity < 1 || quantity > Number(item.product.stock)) {
            throw new Error("Choose a quantity available in stock.");
        }
        setCartItems((current) => current.map((cartItem) => (
            String(cartItem.product._id) === String(productId)
                ? { ...cartItem, quantity }
                : cartItem
        )));
        setCartError("");
    }, [cartItems]);

    const removeFromCart = useCallback((productId) => {
        setCartItems((current) => current.filter((item) => String(item.product._id) !== String(productId)));
        setCartError("");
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
        let userData;
        try {
            userData = await getCompleteUser(payload);
        } catch (error) {
            if (tokenManager.getToken() === accessToken) {
                tokenManager.clearToken();
            }
            throw error;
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
                const userData = await getCompleteUser(payload);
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

    useEffect(() => {
        if (authStatus === "authenticated" && user?.role === "customer") {
            const request = window.setTimeout(() => {
                refreshWishlist().catch(() => {});
            }, 0);
            return () => window.clearTimeout(request);
        }
        return undefined;
    }, [authStatus, user?.role, refreshWishlist]);

    useEffect(() => {
        const customerId = authStatus === "authenticated" && user?.role === "customer"
            ? String(user?._id || user?.id || "")
            : "";
        const request = window.setTimeout(async () => {
            if (!customerId) {
                setCartItems([]);
                setCartOwnerId(null);
                setCartLoading(false);
                return;
            }
            const requestVersion = authVersion.current;

            try {
                const savedCart = localStorage.getItem(`shopsphere-cart-${customerId}`);
                const parsedCart = savedCart ? JSON.parse(savedCart) : [];
                if (!Array.isArray(parsedCart)) {
                    throw new Error("Saved shopping bag data was invalid.");
                }
                const validItems = parsedCart.filter((item) => (
                    item?.product?._id &&
                    Number.isInteger(item.quantity) &&
                    item.quantity > 0
                ));
                const synchronizedItems = await Promise.all(validItems.map(async (item) => {
                    try {
                        const response = await productAPIs.getProductById(item.product._id);
                        const product = response?.product;
                        if (!product?._id) return null;
                        const stock = Number(product.stock);
                        const quantity = Math.min(item.quantity, Number.isFinite(stock) ? stock : 0);
                        return quantity > 0 ? { product, quantity } : null;
                    } catch {
                        return null;
                    }
                }));
                if (requestVersion !== authVersion.current) return;
                const currentItems = synchronizedItems.filter(Boolean);
                setCartItems(currentItems);
                setCartOwnerId(customerId);
                setCartError("");
            } catch {
                if (requestVersion !== authVersion.current) return;
                setCartItems([]);
                setCartOwnerId(customerId);
                setCartError("Could not restore your saved shopping bag.");
            }
            setCartLoading(false);
        }, 0);
        return () => window.clearTimeout(request);
    }, [authStatus, user?._id, user?.id, user?.role]);

    useEffect(() => {
        const customerId = authStatus === "authenticated" && user?.role === "customer"
            ? String(user?._id || user?.id || "")
            : "";
        if (!customerId || cartLoading || cartOwnerId !== customerId) return undefined;

        const request = window.setTimeout(() => {
            try {
                localStorage.setItem(`shopsphere-cart-${customerId}`, JSON.stringify(cartItems));
            } catch {
                setCartError("Your shopping bag could not be saved on this device.");
            }
        }, 0);
        return () => window.clearTimeout(request);
    }, [authStatus, user?._id, user?.id, user?.role, cartItems, cartOwnerId, cartLoading]);

    const isWishlistCustomer = authStatus === "authenticated" && user?.role === "customer";
    const wishlistProductIds = useMemo(
        () => wishlistProducts.map((product) => String(product._id)),
        [wishlistProducts]
    );
    const cartCount = useMemo(
        () => cartItems.reduce((total, item) => total + item.quantity, 0),
        [cartItems]
    );
    const cartSubtotal = useMemo(
        () => cartItems.reduce((total, item) => total + Number(item.product.price) * item.quantity, 0),
        [cartItems]
    );

    const contextValue = useMemo(() => ({
        user, authStatus,
        isAuthenticated: authStatus === "authenticated",
        login, logout, setSession, clearSession,
        wishlistProducts: isWishlistCustomer ? wishlistProducts : [],
        wishlistProductIds: isWishlistCustomer ? wishlistProductIds : [],
        wishlistLoading: isWishlistCustomer && wishlistLoading,
        wishlistLoaded: isWishlistCustomer ? wishlistLoaded : authStatus !== "loading",
        wishlistError: isWishlistCustomer ? wishlistError : "",
        refreshWishlist, toggleWishlist,
        cartItems: isWishlistCustomer ? cartItems : [],
        cartCount: isWishlistCustomer ? cartCount : 0,
        cartSubtotal: isWishlistCustomer ? cartSubtotal : 0,
        cartLoading: isWishlistCustomer && cartLoading,
        cartError: isWishlistCustomer ? cartError : "",
        addToCart, updateCartQuantity, removeFromCart
    }), [
        user, authStatus, isWishlistCustomer, login, logout, setSession, clearSession,
        wishlistProducts, wishlistProductIds, wishlistLoading, wishlistLoaded, wishlistError,
        refreshWishlist, toggleWishlist, cartItems, cartCount, cartSubtotal, cartLoading, cartError,
        addToCart, updateCartQuantity, removeFromCart
    ]);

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