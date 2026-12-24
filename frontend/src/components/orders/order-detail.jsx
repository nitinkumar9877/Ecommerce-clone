'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { FiArrowLeft, FiMapPin, FiPackage, FiShield, FiTruck } from 'react-icons/fi';
import { customerAPIs } from '@/services/customer.services';
import { sellerAPIs } from '@/services/seller.services';
import { useAuth } from '@/context/auth-context';
import HoldToCancel from './hold-to-cancel';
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
const statusNames = {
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

export default function OrderDetail({ orderId, role }) {
    const { user } = useAuth();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const basePath = role === 'seller' ? '/me-seller/orders' : '/customer/orders';
    const status = order?.orderStatus || 'placed';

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

    const performCustomerCancel = async () => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            await customerAPIs.cancelOrder(orderId);
            setMessage('Order cancelled successfully.');
            setOrder(await fetchOrder());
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
            if (status === 'placed') {
                await sellerAPIs.confirmOrder(orderId);
                setMessage('Order confirmed successfully.');
            } else if (status === 'confirmed') {
                await sellerAPIs.completeProcessing(orderId);
                setMessage('Order moved to processing.');
            }
            setOrder(await fetchOrder());
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'The order status could not be updated.');
        } finally {
            setBusy(false);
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
    const activeMilestone = milestones.indexOf(status);
    const canceled = status === 'cancelled' || status === 'returned';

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
                    <span className={`${styles.status} ${styles[`${status.replace(/[^a-z_]/g, '')}Status`] || styles.placedStatus}`}>{status.replaceAll('_', ' ')}</span>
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
                                    {milestones.map((milestone, index) => (
                                        <li className={`${styles.milestone} ${index <= activeMilestone ? styles.milestoneReached : ''}`} key={milestone}>
                                            <span className={styles.milestoneDot} />
                                            <div>
                                                <strong>{statusNames[milestone]}</strong>
                                                {milestone === 'placed' && <small>{formatDate(order.createdAt)}</small>}
                                                {milestone === status && milestone === 'delivered' && order.deliveredAt && <small>{formatDate(order.deliveredAt)}</small>}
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
                                                    ? <img src={imageUrl} alt={name} loading="lazy" />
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
                            <span className={styles.paymentBadge}><FiShield aria-hidden="true" /> Secure checkout</span>
                            <h2>Cash on delivery</h2>
                            <p>Payment is due when your order arrives. Online payment options are not available yet.</p>
                        </article>
                        {role === 'customer' && status === 'placed' && (
                            <HoldToCancel onCancel={performCustomerCancel} disabled={busy} />
                        )}
                        {role === 'seller' && ['placed', 'confirmed'].includes(status) && (
                            <button className={styles.confirmButton} type="button" disabled={busy} onClick={performSellerUpdate}>
                                {busy ? 'Updating order…' : status === 'placed' ? 'Confirm this order' : 'Start processing'}
                            </button>
                        )}
                    </aside>
                </section>
            </div>
        </main>
    );
}
