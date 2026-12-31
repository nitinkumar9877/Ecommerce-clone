'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { FiArrowRight, FiPackage, FiRefreshCw } from 'react-icons/fi';
import { customerAPIs } from '@/services/customer.services';
import { sellerAPIs } from '@/services/seller.services';
import { useAuth } from '@/context/auth-context';
import HoldToCancel from './hold-to-cancel';
import { canCancelCustomerOrder } from './order-cancellation';
import styles from './orders.module.scss';

const orderTabs = [
    { key: 'all', label: 'All orders' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
];

const sellerOrderTabs = [
    { key: 'all', label: 'All orders' },
    { key: 'pending', label: 'Awaiting confirmation' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'returned', label: 'Returned' },
];

function getOrders(response) {
    const body = response?.data ?? response ?? {};
    if (body.success === false) {
        throw new Error(body.message || 'Orders could not be loaded.');
    }
    const orders = Array.isArray(body) ? body : body.orders ?? body.data;
    if (!Array.isArray(orders)) {
        throw new Error('The orders response was not in the expected format.');
    }
    return orders;
}

function getOrderProducts(order, role, sellerId) {
    const products = Array.isArray(order.products) ? order.products : [];
    if (role !== 'seller') return products;
    return products.filter((item) => {
        const ownerId = typeof item.seller === 'object' ? item.seller?._id : item.seller;
        return String(ownerId) === String(sellerId);
    });
}

function getProductImage(item) {
    return item.product?.images?.[0]?.url || item.images?.[0]?.url;
}

function getOrderAmount(order, products, role) {
    if (role !== 'seller') return Number(order.totalAmount) || 0;
    return products.reduce((sum, item) => sum + (Number(item.subtotal) || Number(item.pricePerUnit) * Number(item.quantity) || 0), 0);
}

function formatMoney(value) {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(Number(value) || 0);
}

function formatDate(value) {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusClass(status) {
    const safeStatus = String(status || 'placed').toLowerCase().replace(/[^a-z_]/g, '');
    return styles[`${safeStatus}Status`] || styles.placedStatus;
}

function OrderCard({ order, role, sellerId, busy, onCancel, onSellerAction }) {
    const products = getOrderProducts(order, role, sellerId);
    const basePath = role === 'seller' ? '/me-seller/orders' : '/customer/orders';
    const orderId = order._id || order.id;
    const itemCount = products.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

    return (
        <article className={styles.orderCard}>
            <div className={styles.orderCardTop}>
                <div>
                    <p className={styles.orderNumber}>{order.orderNumber || `Order ${String(orderId || '').slice(-8)}`}</p>
                    <p className={styles.orderDate}>Placed {formatDate(order.createdAt)}</p>
                </div>
                <span className={`${styles.status} ${getStatusClass(order.orderStatus)}`}>
                    {(order.orderStatus || 'placed').replaceAll('_', ' ')}
                </span>
            </div>

            <div className={styles.orderProducts}>
                <span className={styles.orderProductImage}>
                    {products[0] && getProductImage(products[0])
                        ? <Image src={getProductImage(products[0])} alt={products[0].productName || products[0].product?.productName || 'Product'} width={72} height={72} sizes="72px" unoptimized />
                        : <FiPackage aria-hidden="true" />}
                </span>
                <div>
                    <strong>{itemCount} {itemCount === 1 ? 'item' : 'items'}</strong>
                    <p>{products.slice(0, 2).map((item) => item.productName || item.product?.productName || 'Product').join(' · ')}{products.length > 2 ? ` + ${products.length - 2} more` : ''}</p>
                </div>
            </div>

            <div className={styles.orderFooter}>
                <div className={styles.total}><small>{role === 'seller' ? 'Your items' : 'Order total'}</small><strong>{formatMoney(getOrderAmount(order, products, role))}</strong></div>
                <div className={styles.orderActions}>
                    {role === 'customer' && canCancelCustomerOrder(order) && (
                        <HoldToCancel onCancel={() => onCancel(orderId)} disabled={busy} />
                    )}
                    {role === 'seller' && ['placed', 'confirmed'].includes(order.orderStatus) && (
                        <button className={styles.confirmButton} type="button" disabled={busy} onClick={() => onSellerAction(orderId, order.orderStatus)}>
                            {busy ? 'Updating…' : order.orderStatus === 'placed' ? 'Confirm order' : 'Start processing'}
                        </button>
                    )}
                    <Link className={styles.viewLink} href={`${basePath}/${orderId}`}>
                        Details <FiArrowRight aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </article>
    );
}

export default function OrderCenter({ role }) {
    const { user } = useAuth();
    const [tab, setTab] = useState('all');
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyOrderId, setBusyOrderId] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const tabs = role === 'seller' ? sellerOrderTabs : orderTabs;
    const title = role === 'seller' ? 'Order desk' : 'Your orders';

    const fetchOrders = useCallback(async () => {
        let response;
        if (role === 'seller') {
            response = tab === 'cancelled'
                ? await sellerAPIs.getCancelledOrders()
                : tab === 'completed'
                    ? await sellerAPIs.getCompletedDeliveries()
                    : tab === 'pending'
                        ? await sellerAPIs.getPendingConfirmationOrders()
                        : tab === 'returned'
                            ? await sellerAPIs.getAllReturnedOrders()
                            : await sellerAPIs.getSellerOrders();
        } else {
            response = tab === 'cancelled'
                ? await customerAPIs.allCancelOrders()
                : tab === 'completed'
                    ? await customerAPIs.allCompletedOrders()
                    : await customerAPIs.getCustomerOrders();
        }
        return getOrders(response);
    }, [role, tab]);

    const loadOrders = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            setOrders(await fetchOrders());
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'Orders could not be loaded.');
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, [fetchOrders]);

    useEffect(() => {
        let active = true;
        fetchOrders()
            .then((result) => {
                if (active) setOrders(result);
            })
            .catch((requestError) => {
                if (!active) return;
                setError(requestError.response?.data?.message || requestError.message || 'Orders could not be loaded.');
                setOrders([]);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [fetchOrders]);

    const cancelOrder = async (orderId) => {
        setBusyOrderId(orderId);
        setError('');
        setMessage('');
        try {
            const result = await customerAPIs.cancelOrder(orderId);
            if (!result?.success) {
                throw new Error(result?.message || 'The order could not be cancelled.');
            }
            const refundStatus = String(result.cancelledOrder?.refund?.status || '').toUpperCase();
            setMessage(refundStatus === 'PENDING'
                ? 'Cancellation accepted. Your refund is being processed.'
                : refundStatus === 'SUCCEEDED'
                    ? 'Order cancelled and refunded successfully.'
                    : 'Order cancelled. You can find it in your cancelled orders.');
            await loadOrders();
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'The order could not be cancelled.');
        } finally {
            setBusyOrderId('');
        }
    };

    const updateSellerOrder = async (orderId, status) => {
        setBusyOrderId(orderId);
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
            await loadOrders();
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'The order status could not be updated.');
        } finally {
            setBusyOrderId('');
        }
    };

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <header className={styles.pageHeader}>
                    <div>
                        <p className={styles.eyebrow}>{role === 'seller' ? 'ShopSphere · seller studio' : 'Your shopping, in one place'}</p>
                        <h1>{title}</h1>
                        <p>{role === 'seller' ? 'Review incoming orders and keep each purchase moving.' : 'Follow every delivery from order placed to doorstep.'}</p>
                    </div>
                    <button className={styles.refreshButton} type="button" onClick={loadOrders} disabled={loading} aria-label="Refresh orders">
                        <FiRefreshCw aria-hidden="true" /> Refresh
                    </button>
                </header>

                <nav className={styles.tabs} aria-label="Filter orders">
                    {tabs.map(({ key, label }) => (
                        <button
                            className={`${styles.tab} ${tab === key ? styles.activeTab : ''}`}
                            type="button"
                            key={key}
                            aria-pressed={tab === key}
                            onClick={() => { setMessage(''); setError(''); setLoading(true); setTab(key); }}
                        >
                            {label}
                        </button>
                    ))}
                </nav>

                {error && <p className={styles.feedbackError} role="alert">{error}</p>}
                {message && <p className={styles.feedbackSuccess} role="status">{message}</p>}

                {loading ? (
                    <div className={styles.loading} role="status" aria-label="Loading orders"><span />Gathering your orders…</div>
                ) : orders.length === 0 ? (
                    <section className={styles.empty}>
                        <span className={styles.emptyIcon}><FiPackage aria-hidden="true" /></span>
                        <h2>{tab === 'all' ? 'No orders here yet' : `No ${tab} orders`}</h2>
                        <p>{role === 'seller' ? 'New customer orders will appear here as soon as they are placed.' : 'When you place an order, its progress and details will show up here.'}</p>
                        {role === 'customer' && <Link href="/" className={styles.primaryLink}>Explore the shop <FiArrowRight aria-hidden="true" /></Link>}
                    </section>
                ) : (
                    <section className={styles.orderGrid} aria-label={`${tab} orders`}>
                        {orders.map((order, index) => (
                            <div className={styles.animatedCard} key={order._id || order.id} style={{ '--card-index': index }}>
                                <OrderCard
                                    order={order}
                                    role={role}
                                    sellerId={user?._id || user?.id}
                                    busy={busyOrderId === (order._id || order.id)}
                                    onCancel={cancelOrder}
                                    onSellerAction={updateSellerOrder}
                                />
                            </div>
                        ))}
                    </section>
                )}
            </div>
        </main>
    );
}
