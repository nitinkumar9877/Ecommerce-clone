'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { FiArrowLeft, FiCheckCircle, FiCreditCard, FiXCircle } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from './stripe-return.module.scss';

const pendingStripeCartKey = 'shopsphere-pending-stripe-cart';

export default function StripeReturn({ completed }) {
    const Icon = completed ? FiCheckCircle : FiXCircle;
    const { user, authStatus, cartItems, cartLoading, removeFromCart } = useAuth();
    const cartHandled = useRef(false);

    useEffect(() => {
        if (!completed) {
            if (cartHandled.current) return;
            cartHandled.current = true;
            try {
                window.sessionStorage.removeItem(pendingStripeCartKey);
            } catch (error) {
                console.error('Unable to clear cancelled Stripe checkout state.', error);
            }
            return;
        }
        if (authStatus !== 'authenticated' || user?.role !== 'customer' || cartLoading || cartHandled.current) return;
        cartHandled.current = true;

        try {
            const serializedIds = window.sessionStorage.getItem(pendingStripeCartKey);
            if (!serializedIds) return;
            const productIds = JSON.parse(serializedIds);
            if (!Array.isArray(productIds) || !productIds.every((id) => typeof id === 'string')) {
                throw new Error('Saved checkout items were invalid.');
            }
            const purchasedIds = new Set(productIds);
            cartItems
                .filter(({ product }) => purchasedIds.has(String(product._id)))
                .forEach(({ product }) => removeFromCart(product._id));
            window.sessionStorage.removeItem(pendingStripeCartKey);
        } catch (error) {
            console.error('Unable to update the saved shopping bag after Stripe checkout.', error);
        }
    }, [completed, authStatus, user?.role, cartItems, cartLoading, removeFromCart]);

    return (
        <main className={styles.page}>
            <section className={styles.card} aria-labelledby="payment-return-title">
                <span className={`${styles.icon} ${completed ? styles.successIcon : styles.cancelIcon}`}>
                    <Icon aria-hidden="true" />
                </span>
                <p className={styles.eyebrow}>Stripe secure checkout</p>
                <h1 id="payment-return-title">
                    {completed ? 'You’re all set' : 'Checkout wasn’t completed'}
                </h1>
                <p className={styles.description}>
                    {completed
                        ? 'Thanks for shopping with ShopSphere. Stripe is confirming your payment, and your order details will appear in your order history shortly.'
                        : 'No payment was completed. Your shopping bag is still here whenever you’re ready to try again.'}
                </p>
                <div className={styles.securityNote}>
                    <FiCreditCard aria-hidden="true" />
                    <span>Payment details are handled securely by Stripe.</span>
                </div>
                <div className={styles.actions}>
                    <Link className={styles.primaryAction} href="/customer/orders">
                        View your orders
                    </Link>
                    <Link className={styles.secondaryAction} href={completed ? '/' : '/cart'}>
                        <FiArrowLeft aria-hidden="true" />
                        {completed ? 'Continue shopping' : 'Return to your bag'}
                    </Link>
                </div>
            </section>
        </main>
    );
}
