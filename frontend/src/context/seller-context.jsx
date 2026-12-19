'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import { useAuth } from '@/context/auth-context';
import { categoryAPIs } from '@/services/catalog.services';
import { sellerAPIs } from '@/services/seller.services';

const SellerContext = createContext(null);

function getErrorMessage(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to load your seller workspace.';
}

export function SellerProvider({ children }) {
    const { user, authStatus } = useAuth();
    const [refreshKey, setRefreshKey] = useState(0);
    const [snapshot, setSnapshot] = useState({
        sellerId: null,
        products: [],
        categories: [],
        error: '',
        revision: -1,
    });

    useEffect(() => {
        const sellerId = user?._id;
        if (authStatus !== 'authenticated' || user?.role !== 'seller' || !sellerId) return undefined;

        let active = true;
        Promise.all([
            sellerAPIs.getActiveProductsOfSeller(sellerId),
            categoryAPIs.getAll(),
        ])
            .then(([productResult, categoryResult]) => {
                if (!Array.isArray(productResult?.products)) {
                    throw new Error('The seller product response was invalid.');
                }
                if (!Array.isArray(categoryResult?.data)) {
                    throw new Error('The category response was invalid.');
                }
                if (active) {
                    setSnapshot({
                        sellerId,
                        products: productResult.products,
                        categories: categoryResult.data,
                        error: '',
                        revision: refreshKey,
                    });
                }
            })
            .catch((requestError) => {
                if (active) {
                    setSnapshot({
                        sellerId,
                        products: [],
                        categories: [],
                        error: getErrorMessage(requestError),
                        revision: refreshKey,
                    });
                }
            });

        return () => {
            active = false;
        };
    }, [authStatus, user?._id, user?.role, refreshKey]);

    const refreshSellerData = useCallback(() => {
        setRefreshKey((current) => current + 1);
    }, []);

    const updateProduct = useCallback((updatedProduct) => {
        if (!updatedProduct?._id) return;
        setSnapshot((current) => {
            if (current.sellerId !== user?._id) return current;
            const exists = current.products.some((product) => product._id === updatedProduct._id);
            return {
                ...current,
                products: exists
                    ? current.products.map((product) => (
                        product._id === updatedProduct._id
                            ? { ...product, ...updatedProduct }
                            : product
                    ))
                    : [updatedProduct, ...current.products],
            };
        });
    }, [user?._id]);

    const removeProduct = useCallback((productId) => {
        setSnapshot((current) => {
            if (current.sellerId !== user?._id) return current;
            return {
                ...current,
                products: current.products.filter((product) => product._id !== productId),
            };
        });
    }, [user?._id]);

    const isSeller = authStatus === 'authenticated' && user?.role === 'seller';
    const isCurrentSeller = snapshot.sellerId === user?._id;
    const isCurrentRevision = snapshot.revision === refreshKey;
    const value = useMemo(() => ({
        products: isCurrentSeller ? snapshot.products : [],
        categories: isCurrentSeller ? snapshot.categories : [],
        loading: authStatus === 'loading' || (isSeller && (!isCurrentSeller || !isCurrentRevision)),
        refreshing: isCurrentSeller && !isCurrentRevision,
        error: isCurrentSeller && isCurrentRevision ? snapshot.error : '',
        refreshSellerData,
        updateProduct,
        removeProduct,
    }), [
        authStatus,
        isCurrentRevision,
        isCurrentSeller,
        isSeller,
        refreshSellerData,
        removeProduct,
        snapshot,
        updateProduct,
    ]);

    return <SellerContext.Provider value={value}>{children}</SellerContext.Provider>;
}

export function useSeller() {
    const context = useContext(SellerContext);
    if (!context) {
        throw new Error('useSeller must be used inside SellerProvider.');
    }
    return context;
}
