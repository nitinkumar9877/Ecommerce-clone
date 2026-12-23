'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { FiShoppingBag } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from './buy-now-button.module.scss';

export default function BuyNowButton({ product, returnTo, compact = false, className = '' }) {
    const router = useRouter();
    const { user, authStatus, addToCart } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [flight, setFlight] = useState(null);
    const navigationTimer = useRef(null);
    const isOutOfStock = Number(product?.stock) < 1;

    useEffect(() => () => {
        if (navigationTimer.current) window.clearTimeout(navigationTimer.current);
    }, []);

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

        const source = document.querySelector(`[data-product-image="${product._id}"]`) ||
            document.querySelector(`[data-product-card="${product._id}"] img`) ||
            document.activeElement;
        const destination = document.querySelector('[data-cart-target="true"]');
        const sourceBounds = source?.getBoundingClientRect();
        const destinationBounds = destination?.getBoundingClientRect();

        setError('');
        try {
            addToCart(product);
            if (!sourceBounds || !destinationBounds || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                router.push('/cart');
                return;
            }

            setBusy(true);
            setFlight({
                image: product.images?.[0]?.url || '',
                startX: sourceBounds.left + sourceBounds.width / 2,
                startY: sourceBounds.top + sourceBounds.height / 2,
                endX: destinationBounds.left + destinationBounds.width / 2,
                endY: destinationBounds.top + destinationBounds.height / 2,
            });
            navigationTimer.current = window.setTimeout(() => router.push('/cart'), 680);
        } catch (requestError) {
            setError(requestError.message || 'Unable to add this product to your bag.');
        }
    };

    return (
        <span className={`${styles.wrapper} ${compact ? styles.compact : ''} ${className}`}>
            <button
                type="button"
                className={styles.button}
                onClick={handleBuy}
                disabled={busy || authStatus === 'loading' || isOutOfStock}
                aria-label={isOutOfStock ? 'Product out of stock' : `Add ${product?.productName || 'product'} to your shopping bag`}
            >
                <FiShoppingBag aria-hidden="true" />
                <span>{busy ? 'Added to bag' : 'Add to bag'}</span>
            </button>
            {error && <span className={styles.error} role="alert">{error}</span>}
            {flight && typeof document !== 'undefined' && createPortal(
                <span
                    className={styles.flight}
                    style={{
                        '--flight-x': `${flight.endX - flight.startX}px`,
                        '--flight-y': `${flight.endY - flight.startY}px`,
                        left: `${flight.startX - 30}px`,
                        top: `${flight.startY - 30}px`,
                    }}
                    aria-hidden="true"
                    onAnimationEnd={() => {
                        window.dispatchEvent(new Event('cart:flight-complete'));
                    }}
                >
                    {flight.image
                        ? <span className={styles.flightArtwork} style={{ backgroundImage: `url("${flight.image}")` }} />
                        : <FiShoppingBag />}
                </span>,
                document.body
            )}
        </span>
    );
}
