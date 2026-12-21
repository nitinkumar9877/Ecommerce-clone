'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiHeart } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from './wishlist-button.module.scss';

export default function WishlistButton({ product, returnTo, className = '' }) {
    const router = useRouter();
    const { user, authStatus, wishlistProductIds, toggleWishlist } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const productId = product?._id || product?.id;
    const active = wishlistProductIds.includes(String(productId));

    const handleClick = async () => {
        if (busy || !productId) return;
        if (authStatus === 'loading') return;
        if (authStatus !== 'authenticated') {
            const next = returnTo || '/wishlist';
            router.push(`/login?next=${encodeURIComponent(next)}`);
            return;
        }
        if (user?.role !== 'customer') {
            setError('Wishlist is available to customer accounts.');
            return;
        }

        setBusy(true);
        setError('');
        try {
            await toggleWishlist(product);
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'Unable to update your wishlist.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <span className={`${styles.wrapper} ${className}`}>
            <button
                type="button"
                className={`${styles.button} ${active ? styles.active : ''}`}
                onClick={handleClick}
                disabled={busy || authStatus === 'loading'}
                aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={active}
                title={active ? 'Remove from wishlist' : 'Add to wishlist'}
            >
                <FiHeart aria-hidden="true" />
                <span className={styles.visuallyHidden}>
                    {busy ? 'Updating wishlist' : active ? 'Saved to wishlist' : 'Save to wishlist'}
                </span>
            </button>
            {error && <span className={styles.error} role="status">{error}</span>}
        </span>
    );
}
