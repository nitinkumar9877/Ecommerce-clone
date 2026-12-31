'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { FiAlertCircle, FiArrowLeft, FiCheckCircle, FiClock, FiMapPin, FiPackage, FiRefreshCw, FiShield, FiTruck } from 'react-icons/fi';
import { customerAPIs } from '@/services/customer.services';
import { sellerAPIs } from '@/services/seller.services';
import { useAuth } from '@/context/auth-context';
import HoldToCancel from './hold-to-cancel';
import { canCancelCustomerOrder } from './order-cancellation';
import styles from './orders.module.scss';

function getOrder(response) {
    const body = response?.data ?? response ?? {};
    return body.order ?? body.data ?? body;
}

function formatMoney(value) {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(Number(value) || 0);
}

function formatDate(value) {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function sellerOwnsItem(item, sellerId) {
    const itemSellerId = typeof item.seller === 'object' ? item.seller?._id : item.seller;
    return String(itemSellerId) === String(sellerId);
}

function getProductImage(item) {
    return item.product?.images?.[0]?.url || item.images?.[0]?.url;
}

const milestones = ['placed', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'completed'];
const sellerNextStatus = {
    placed: 'confirmed',
    confirmed: 'processing',
    processing: 'shipped',
    shipped: 'out_for_delivery',
    out_for_delivery: 'delivered',
    delivered: 'completed',
};
const statusNames = {
    pending_payment: 'Awaiting payment confirmation',
    placed: 'Order placed',
    confirmed: 'Confirmed by seller',
    processing: 'Preparing your order',
    shipped: 'On its way',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    completed: 'Completed',
    cancelled: 'Cancelled',
    returned: 'Returned',
};

function getPaymentPresentation(order) {
    const method = String(order.paymentMethod || '').toLowerCase();
    const status = String(order.paymentStatus || '').toLowerCase();
    const isStripe = method === 'stripe';
    const methodLabel = isStripe ? 'Online payment · Stripe' : method === 'cod' ? 'Cash on delivery' : 'Payment method';
    const refundStatus = String(order.refundStatus || '').toUpperCase();

    if (isStripe && ['REQUESTED', 'PENDING'].includes(refundStatus)) {
        return {
            methodLabel,
            statusLabel: 'Refund processing',
            badgeLabel: 'REFUND PENDING',
            description: 'Stripe is processing this refund. The order and payment status will update when Stripe confirms the outcome.',
            statusClass: 'paymentPending',
            StatusIcon: FiClock,
        };
    }

    if (isStripe && refundStatus === 'FAILED') {
        return {
            methodLabel,
            statusLabel: 'Refund unsuccessful',
            badgeLabel: 'REFUND FAILED',
            description: 'The refund was not completed. The original payment remains recorded; contact support for assistance.',
            statusClass: 'paymentFailed',
            StatusIcon: FiAlertCircle,
        };
    }

    if (isStripe && status === 'paid' && Number(order.refundedAmountMinor) > 0) {
        return {
            methodLabel,
            statusLabel: 'Partially refunded',
            badgeLabel: 'PARTIAL REFUND',
            description: 'A partial refund has been confirmed by Stripe.',
            statusClass: 'paymentPending',
            StatusIcon: FiCheckCircle,
        };
    }

    if (status === 'paid') {
        return {
            methodLabel,
            statusLabel: 'Payment received',
            badgeLabel: 'PAID',
            description: order.paidAt ? `Paid ${formatDate(order.paidAt)}.` : 'Your payment has been confirmed.',
            statusClass: 'paymentPaid',
            StatusIcon: FiCheckCircle,
        };
    }

    if (status === 'failed') {
        return {
            methodLabel,
            statusLabel: 'Payment unsuccessful',
            badgeLabel: 'FAILED',
            description: 'The payment was not confirmed. If you believe you were charged, contact support before trying again.',
            statusClass: 'paymentFailed',
            StatusIcon: FiAlertCircle,
        };
    }

    if (status === 'refunded') {
        return {
            methodLabel,
            statusLabel: 'Payment refunded',
            badgeLabel: 'REFUNDED',
            description: 'The payment has been refunded.',
            statusClass: 'paymentRefunded',
            StatusIcon: FiCheckCircle,
        };
    }

    if (status === 'pending') {
        return {
            methodLabel,
            statusLabel: isStripe ? 'Confirming online payment' : method === 'cod' ? 'Due on delivery' : 'Payment confirmation pending',
            badgeLabel: isStripe ? 'PENDING CONFIRMATION' : method === 'cod' ? 'DUE ON DELIVERY' : 'PENDING',
            description: isStripe
                ? 'Stripe confirmation is still pending. This page checks periodically; refresh for the latest status.'
                : method === 'cod'
                    ? 'Pay when your order arrives.'
                    : 'The payment status has not been confirmed yet.',
            statusClass: 'paymentPending',
            StatusIcon: FiClock,
        };
    }

    return {
        methodLabel,
        statusLabel: 'Payment status unavailable',
        badgeLabel: 'STATUS UNAVAILABLE',
        description: 'We could not read a confirmed payment status for this order.',
        statusClass: 'paymentUnknown',
        StatusIcon: FiAlertCircle,
    };
}

export default function OrderDetail({ orderId, role }) {
    const { user } = useAuth();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [paymentRefreshing, setPaymentRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const basePath = role === 'seller' ? '/me-seller/orders' : '/customer/orders';
    const status = order?.orderStatus || 'placed';
    const sellerAction = status === 'delivered' &&
        String(order?.paymentMethod || '').toUpperCase() === 'COD' &&
        String(order?.paymentStatus || '').toLowerCase() !== 'paid'
        ? 'collect_cod_payment'
        : sellerNextStatus[status];

    const fetchOrder = useCallback(async () => {
        const response = role === 'seller'
            ? await sellerAPIs.getOrderById(orderId)
            : await customerAPIs.getCustomerOrderByOrderId(orderId);
        const result = getOrder(response);
        if (!result?._id && !result?.id) {
            throw new Error('This order could not be found.');
        }
        return result;
    }, [orderId, role]);

    useEffect(() => {
        let active = true;
        fetchOrder()
            .then((result) => {
                if (active) setOrder(result);
            })
            .catch((requestError) => {
                if (!active) return;
                setError(requestError.response?.data?.message || requestError.message || 'Order details could not be loaded.');
                setOrder(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [fetchOrder]);

    useEffect(() => {
        const isStripePending = role === 'customer'
            && String(order?.paymentMethod || '').toLowerCase() === 'stripe'
            && String(order?.paymentStatus || '').toLowerCase() === 'pending';
        if (!isStripePending) return undefined;

        let active = true;
        let checking = false;
        let attempts = 0;
        const interval = window.setInterval(async () => {
            if (checking) return;
            checking = true;
            attempts += 1;
            try {
                const latestOrder = await fetchOrder();
                if (!active) return;
                setOrder(latestOrder);
                if (String(latestOrder.paymentStatus || '').toLowerCase() !== 'pending' || attempts >= 10) {
                    window.clearInterval(interval);
                }
            } catch (requestError) {
                if (active) {
                    setError(requestError.response?.data?.message || requestError.message || 'Payment status could not be refreshed.');
                }
                window.clearInterval(interval);
            } finally {
                checking = false;
            }
        }, 3000);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [fetchOrder, order?.paymentMethod, order?.paymentStatus, role]);

    const performCustomerCancel = async () => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const result = await customerAPIs.cancelOrder(orderId);
            if (!result?.success) {
                throw new Error(result?.message || 'The order could not be cancelled.');
            }

            const refundStatus = String(result.refund?.status || '').toUpperCase();
            setMessage(refundStatus === 'PENDING'
                ? 'Cancellation accepted. Your refund is being processed.'
                : refundStatus === 'REQUESTED'
                    ? 'Cancellation accepted. Your refund outcome is being confirmed.'
                : refundStatus === 'SUCCEEDED'
                    ? 'Order cancelled and refunded successfully.'
                    : 'Order cancelled successfully.');

            try {
                setOrder(await fetchOrder());
            } catch (refreshError) {
                setError(
                    `The cancellation request was accepted, but order details could not be refreshed: ${
                        refreshError.response?.data?.message || refreshError.message || 'Please refresh this page.'
                    }`
                );
            }
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'The order could not be cancelled.');
        } finally {
            setBusy(false);
        }
    };

    const performSellerUpdate = async () => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            if (sellerAction === 'collect_cod_payment') {
                await sellerAPIs.collectCodPayment(orderId);
                setMessage('COD payment collected.');
            } else if (status === 'placed') {
                await sellerAPIs.confirmOrder(orderId);
                setMessage('Order confirmed successfully.');
            } else if (status === 'confirmed') {
                await sellerAPIs.completeProcessing(orderId);
                setMessage('Order moved to processing.');
            } else if (sellerAction) {
                await sellerAPIs.updateOrderStatus(orderId, sellerAction);
                setMessage(`Order moved to ${sellerAction.replaceAll('_', ' ')}.`);
            }
            setOrder(await fetchOrder());
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'The order status could not be updated.');
        } finally {
            setBusy(false);
        }
    };

    const refreshPaymentStatus = async () => {
        setPaymentRefreshing(true);
        setError('');
        try {
            setOrder(await fetchOrder());
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'Payment status could not be refreshed.');
        } finally {
            setPaymentRefreshing(false);
        }
    };

    if (loading) {
        return <main className={styles.page}><div className={styles.container}><div className={styles.loading} role="status"><span />Loading order details…</div></div></main>;
    }

    if (error && !order) {
        return (
            <main className={styles.page}>
                <div className={styles.container}>
                    <Link href={basePath} className={styles.backLink}><FiArrowLeft aria-hidden="true" /> Back to orders</Link>
                    <p className={styles.feedbackError} role="alert">{error}</p>
                </div>
            </main>
        );
    }
    if (!order) return null;

    const sellerId = user?._id || user?.id;
    const allProducts = Array.isArray(order.products) ? order.products : [];
    const products = role === 'seller' ? allProducts.filter((item) => sellerOwnsItem(item, sellerId)) : allProducts;
    const total = role === 'seller'
        ? products.reduce((sum, item) => sum + (Number(item.subtotal) || Number(item.pricePerUnit) * Number(item.quantity) || 0), 0)
        : Number(order.totalAmount) || 0;
    const activeMilestone = status === 'pending_payment' ? 0 : milestones.indexOf(status);
    const canceled = status === 'cancelled' || status === 'returned';
    const canCancel = role === 'customer' && canCancelCustomerOrder(order);
    const displayedMilestones = status === 'pending_payment' ? ['pending_payment'] : milestones;
    const currentPayment = getPaymentPresentation(order);
    const PaymentStatusIcon = currentPayment.StatusIcon;

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <Link href={basePath} className={styles.backLink}><FiArrowLeft aria-hidden="true" /> Back to orders</Link>

                <header className={styles.detailHeader}>
                    <div>
                        <p className={styles.eyebrow}>{role === 'seller' ? 'Seller order' : 'Order details'}</p>
                        <h1>{order.orderNumber || `Order ${String(order._id || order.id).slice(-8)}`}</h1>
                        <p>Placed {formatDate(order.createdAt)}</p>
                    </div>
                    <span className={`${styles.status} ${styles[`${status.replace(/[^a-z_]/g, '')}Status`] || styles.placedStatus}`}>
                        {status === 'pending_payment' ? 'awaiting payment' : status.replaceAll('_', ' ')}
                    </span>
                </header>

                {error && <p className={styles.feedbackError} role="alert">{error}</p>}
                {message && <p className={styles.feedbackSuccess} role="status">{message}</p>}

                <section className={styles.detailGrid}>
                    <div className={styles.detailMain}>
                        <article className={styles.detailPanel}>
                            <div className={styles.panelHeading}><FiTruck aria-hidden="true" /><h2>Order journey</h2></div>
                            {canceled ? (
                                <p className={styles.cancelledNotice}>This order is {status}. {order.cancelledAt ? `Updated ${formatDate(order.cancelledAt)}.` : ''}</p>
                            ) : (
                                <ol className={styles.timeline}>
                                    {displayedMilestones.map((milestone, index) => (
                                        <li className={`${styles.milestone} ${index <= activeMilestone ? styles.milestoneReached : ''}`} key={milestone}>
                                            <span className={styles.milestoneDot} />
                                            <div>
                                                <strong>{statusNames[milestone]}</strong>
                                                {milestone === 'placed' && <small>{formatDate(order.createdAt)}</small>}
                                                {milestone === status && milestone === 'delivered' && order.deliveredAt && <small>{formatDate(order.deliveredAt)}</small>}
                                                {milestone === 'pending_payment' && <small>The order will move forward after Stripe confirms payment.</small>}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </article>

                        <article className={styles.detailPanel}>
                            <div className={styles.panelHeading}><FiPackage aria-hidden="true" /><h2>Items in this order</h2></div>
                            <div className={styles.lineItems}>
                                {products.map((item, index) => {
                                    const name = item.productName || item.product?.productName || 'Product';
                                    const price = Number(item.pricePerUnit ?? item.product?.price) || 0;
                                    const quantity = Number(item.quantity) || 0;
                                    const imageUrl = getProductImage(item);
                                    return (
                                        <div className={styles.lineItem} key={`${item.product?._id || item.product || name}-${index}`}>
                                            <span className={styles.detailProductImage}>
                                                {imageUrl
                                                    ? <Image src={imageUrl} alt={name} width={72} height={72} sizes="72px" unoptimized />
                                                    : <FiPackage aria-hidden="true" />}
                                            </span>
                                            <div className={styles.lineDescription}><strong>{name}</strong><small>{quantity} × {formatMoney(price)}</small></div>
                                            <strong>{formatMoney(item.subtotal ?? price * quantity)}</strong>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className={styles.detailTotal}><span>{role === 'seller' ? 'Your items total' : 'Order total'}</span><strong>{formatMoney(total)}</strong></div>
                        </article>
                    </div>

                    <aside className={styles.detailSide}>
                        <article className={styles.detailPanel}>
                            <div className={styles.panelHeading}><FiMapPin aria-hidden="true" /><h2>Delivery address</h2></div>
                            <address className={styles.address}>
                                <strong>{order.shippingAddress?.name || 'Recipient'}</strong>
                                <span>{order.shippingAddress?.addressLine}</span>
                                <span>{[order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.pincode].filter(Boolean).join(', ')}</span>
                                <span>{order.shippingAddress?.country}</span>
                                <span>{order.shippingAddress?.phoneNum}</span>
                            </address>
                        </article>
                        <article className={styles.paymentPanel}>
                            <span className={styles.paymentBadge}><FiShield aria-hidden="true" /> {currentPayment.methodLabel}</span>
                            <h2 className={styles.paymentTitle}>{currentPayment.statusLabel}</h2>
                            <p>{currentPayment.description}</p>
                            <span
                                className={`${styles.paymentStatus} ${styles[currentPayment.statusClass]}`}
                                role="status"
                                aria-live="polite"
                            >
                                <PaymentStatusIcon aria-hidden="true" />
                                {currentPayment.badgeLabel}
                            </span>
                            {role === 'customer'
                                && String(order.paymentMethod || '').toLowerCase() === 'stripe'
                                && String(order.paymentStatus || '').toLowerCase() === 'pending' && (
                                    <button
                                        className={styles.refreshPaymentButton}
                                        type="button"
                                        onClick={refreshPaymentStatus}
                                        disabled={paymentRefreshing}
                                    >
                                        <FiRefreshCw aria-hidden="true" />
                                        {paymentRefreshing ? 'Checking…' : 'Refresh payment status'}
                                    </button>
                                )}
                        </article>
                        {canCancel && (
                            <HoldToCancel onCancel={performCustomerCancel} disabled={busy} />
                        )}
                        {role === 'seller' && sellerAction && (
                            <button className={styles.confirmButton} type="button" disabled={busy} onClick={performSellerUpdate}>
                                {busy ? 'Updating order…' : sellerAction === 'collect_cod_payment'
                                    ? 'Collect COD payment'
                                    : `Move to ${sellerAction.replaceAll('_', ' ')}`}
                            </button>
                        )}
                    </aside>
                </section>
            </div>
        </main>
    );
}
