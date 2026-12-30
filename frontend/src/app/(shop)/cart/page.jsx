'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FiAlertCircle, FiArrowLeft, FiMinus, FiPackage, FiPlus, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import CustomerCheckout from '@/components/orders/customer-checkout';
import styles from './cart.module.scss';

const formatMoney = (value) => new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
}).format(Number(value) || 0);

export default function CartPage() {
    const router = useRouter();
    const {
        user,
        authStatus,
        cartItems,
        cartCount,
        cartSubtotal,
        cartLoading,
        cartError,
        updateCartQuantity,
        removeFromCart,
    } = useAuth();
    const [error, setError] = useState('');
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const isCustomer = authStatus === 'authenticated' && user?.role === 'customer';

    const changeQuantity = (productId, quantity) => {
        setError('');
        try {
            updateCartQuantity(productId, quantity);
        } catch (requestError) {
            setError(requestError.message || 'Unable to update quantity.');
        }
    };

    const handleOrderPlaced = (order) => {
        cartItems.forEach(({ product }) => removeFromCart(product._id));
        router.push(order?._id ? `/customer/orders/${order._id}` : '/customer/orders');
    };

    if (authStatus === 'loading' || (isCustomer && cartLoading)) {
        return <main className={styles.page} aria-busy="true"><div className={styles.loading}>Preparing your shopping bag…</div></main>;
    }

    if (!isCustomer) {
        return (
            <main className={styles.page}>
                <section className={styles.empty}>
                    <FiShoppingBag aria-hidden="true" />
                    <h1>Customer shopping bag</h1>
                    <p>Sign in with a customer account to keep products in your bag.</p>
                    <Link href="/login?next=%2Fcart" className={styles.primaryLink}>Sign in</Link>
                </section>
            </main>
        );
    }

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}><FiArrowLeft aria-hidden="true" /> Continue shopping</Link>
                <header className={styles.heading}>
                    <div className={styles.headingIcon}><FiShoppingBag aria-hidden="true" /></div>
                    <div>
                        <p className={styles.eyebrow}>Your picks</p>
                        <h1>Shopping bag</h1>
                    </div>
                    <span className={styles.count}>{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
                </header>

                {(error || cartError) && <div className={styles.error} role="alert"><FiAlertCircle aria-hidden="true" />{error || cartError}</div>}

                {cartItems.length === 0 ? (
                    <section className={styles.empty}>
                        <FiPackage aria-hidden="true" />
                        <h2>Your bag is taking a breather</h2>
                        <p>Choose a product and use Buy now to add it here.</p>
                        <Link href="/" className={styles.primaryLink}>Explore products</Link>
                    </section>
                ) : (
                    <div className={styles.layout}>
                        <section className={styles.items} aria-label="Products in your shopping bag">
                            {cartItems.map(({ product, quantity }) => (
                                <article className={styles.item} key={product._id}>
                                    <Link href={`/products/${product._id}`} className={styles.image} aria-label={`View ${product.productName}`}>
                                        {product.images?.[0]?.url
                                            ? <img src={product.images[0].url} alt={product.productName} />
                                            : <FiPackage aria-hidden="true" />}
                                    </Link>
                                    <div className={styles.itemDetails}>
                                        <Link href={`/products/${product._id}`} className={styles.productName}>{product.productName}</Link>
                                        <span className={styles.availability}>
                                            {product.stock >= quantity ? 'Available' : 'Stock has changed'}
                                        </span>
                                        <strong>{formatMoney(product.price)}</strong>
                                    </div>
                                    <div className={styles.itemActions}>
                                        <div className={styles.quantity} aria-label={`Quantity: ${quantity}`}>
                                            <button
                                                type="button"
                                                onClick={() => changeQuantity(product._id, quantity - 1)}
                                                disabled={quantity <= 1}
                                                aria-label={`Decrease ${product.productName} quantity`}
                                            >
                                                <FiMinus aria-hidden="true" />
                                            </button>
                                            <span>{quantity}</span>
                                            <button
                                                type="button"
                                                onClick={() => changeQuantity(product._id, quantity + 1)}
                                                disabled={quantity >= Number(product.stock)}
                                                aria-label={`Increase ${product.productName} quantity`}
                                            >
                                                <FiPlus aria-hidden="true" />
                                            </button>
                                        </div>
                                        <strong className={styles.lineTotal}>{formatMoney(Number(product.price) * quantity)}</strong>
                                        <button
                                            className={styles.removeButton}
                                            type="button"
                                            onClick={() => removeFromCart(product._id)}
                                            aria-label={`Remove ${product.productName} from bag`}
                                        >
                                            <FiTrash2 aria-hidden="true" /> Remove
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </section>

                        <aside className={styles.summary}>
                            <h2>Order summary</h2>
                            <div><span>Items ({cartCount})</span><strong>{formatMoney(cartSubtotal)}</strong></div>
                            <div><span>Shipping</span><strong>Calculated at checkout</strong></div>
                            <div className={styles.total}><span>Subtotal</span><strong>{formatMoney(cartSubtotal)}</strong></div>
                            <button
                                type="button"
                                className={styles.checkoutButton}
                                aria-expanded={checkoutOpen}
                                aria-controls="customer-checkout"
                                onClick={() => setCheckoutOpen((open) => !open)}
                            >
                                {checkoutOpen ? 'Hide checkout options' : 'Continue to checkout'}
                            </button>
                            <p className={styles.checkoutNote}>Choose secure Stripe checkout or pay with cash on delivery.</p>
                            {checkoutOpen && (
                                <CustomerCheckout
                                    id="customer-checkout"
                                    cartItems={cartItems}
                                    user={user}
                                    onOrderPlaced={handleOrderPlaced}
                                />
                            )}
                        </aside>
                    </div>
                )}
            </div>
        </main>
    );
}
