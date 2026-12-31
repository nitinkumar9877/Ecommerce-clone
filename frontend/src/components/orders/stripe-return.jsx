'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { FiArrowLeft, FiCheckCircle, FiClock, FiCreditCard, FiXCircle } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import { customerAPIs } from '@/services/customer.services';
import styles from './stripe-return.module.scss';

export default function StripeReturn({ completed }) {
    const { user, authStatus, cartItems, cartLoading, removeFromCart } = useAuth();
    const cartHandled = useRef(false);
    const [paymentState, setPaymentState] = useState(completed ? 'checking' : 'cancelled');
    const verified = completed && paymentState === 'paid';
    const Icon = completed
        ? verified ? FiCheckCircle : paymentState === 'failed' ? FiXCircle : FiClock
        : FiXCircle;

    useEffect(() => {
        if (!completed) {
            if (cartHandled.current) return;
            cartHandled.current = true;
            setPaymentState('cancelled');
            return;
        }
        if (authStatus !== 'authenticated' || user?.role !== 'customer' || cartLoading || cartHandled.current) return;
        cartHandled.current = true;

        let active = true;
        let timeout;
        let attempts = 0;
        const sessionId = new URLSearchParams(window.location.search).get('session_id');

        const verifyPayment = async () => {
            if (!sessionId) {
                setPaymentState('pending');
                return;
            }

            try {
                const result = await customerAPIs.getStripeCheckoutStatus(sessionId);
                if (!active) return;
                if (result?.paymentStatus === 'SUCCEEDED') {
                    setPaymentState('paid');
                    try {
                        const productIds = result.purchasedProductIds;
                        if (Array.isArray(productIds) && productIds.every((id) => typeof id === 'string')) {
                            const purchasedIds = new Set(productIds);
                            cartItems
                                .filter(({ product }) => purchasedIds.has(String(product._id)))
                                .forEach(({ product }) => removeFromCart(product._id));
                        }
                    } catch (error) {
                        console.error('Unable to update the saved shopping bag after verified payment.', error);
                    }
                    await customerAPIs.clearPendingStripeIdempotencyKey();
                    return;
                }
                if (result?.paymentStatus === 'FAILED') {
                    setPaymentState('failed');
                    await customerAPIs.clearPendingStripeIdempotencyKey();
                    return;
                }
            } catch {
                // A webhook may not have associated the session yet; continue checking.
            }

            attempts += 1;
            if (attempts >= 10) {
                setPaymentState('pending');
                return;
            }
            timeout = window.setTimeout(verifyPayment, 2000);
        };

        verifyPayment();
        return () => {
            active = false;
            window.clearTimeout(timeout);
        };
    }, [completed, authStatus, user?.role, cartItems, cartLoading, removeFromCart]);

    return (
        <main className={styles.page}>
            <section className={styles.card} aria-labelledby="payment-return-title">
                <span className={`${styles.icon} ${completed ? styles.successIcon : styles.cancelIcon}`}>
                    <Icon aria-hidden="true" />
                </span>
                <p className={styles.eyebrow}>Stripe secure checkout</p>
                <h1 id="payment-return-title">
                    {verified
                        ? 'Payment confirmed'
                        : completed
                            ? paymentState === 'failed' ? 'Payment was not completed' : 'Payment confirmation pending'
                            : 'Checkout wasn’t completed'}
                </h1>
                <p className={styles.description}>
                    {verified
                        ? 'Stripe has confirmed your payment. Your purchased items have been removed from your bag.'
                        : completed
                            ? paymentState === 'failed'
                                ? 'Stripe did not confirm this payment. Your bag is unchanged; you can safely try checkout again.'
                                : 'We are waiting for Stripe to confirm the payment. Your bag is unchanged; check your order history for updates.'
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
                    <Link className={styles.secondaryAction} href={verified ? '/' : '/cart'}>
                        <FiArrowLeft aria-hidden="true" />
                        {completed ? 'Continue shopping' : 'Return to your bag'}
                    </Link>
                </div>
            </section>
        </main>
    );
}
