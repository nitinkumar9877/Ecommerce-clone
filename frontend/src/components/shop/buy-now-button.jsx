'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiShoppingBag } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from './buy-now-button.module.scss';

export default function BuyNowButton({ product, returnTo, compact = false, className = '' }) {
    const router = useRouter();
    const { user, authStatus, addToCart } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const isOutOfStock = Number(product?.stock) < 1;

    const handleBuy = () => {
        if (busy) return;
        if (authStatus === 'loading') return;
        if (authStatus !== 'authenticated') {
            router.push(`/login?next=${encodeURIComponent(returnTo || `/products/${product._id}`)}`);
            return;
        }
        if (user?.role !== 'customer') {
            setError('Only customer accounts can buy products.');
            return;
        }

        setBusy(true);
        setError('');
        try {
            addToCart(product);
            router.push('/cart');
        } catch (requestError) {
            setError(requestError.message || 'Unable to add this product to your bag.');
            setBusy(false);
        }
    };

    return (
        <span className={`${styles.wrapper} ${compact ? styles.compact : ''} ${className}`}>
            <button
                type="button"
                className={styles.button}
                onClick={handleBuy}
                disabled={busy || authStatus === 'loading' || isOutOfStock}
                aria-label={isOutOfStock ? 'Product out of stock' : `Buy ${product?.productName || 'product'}`}
            >
                <FiShoppingBag aria-hidden="true" />
                <span>{busy ? 'Opening bag…' : 'Buy now'}</span>
            </button>
            {error && <span className={styles.error} role="alert">{error}</span>}
        </span>
    );
}
