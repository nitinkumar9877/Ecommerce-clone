'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { FiAlertCircle, FiArrowRight, FiHeart, FiPackage } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import BuyNowButton from '@/components/shop/buy-now-button';
import WishlistButton from '@/components/shop/wishlist-button';
import styles from './wishlist.module.scss';

function getSellerId(product) {
    return typeof product.seller === 'string' ? product.seller : product.seller?._id;
}

export default function WishlistPage() {
    const {
        user,
        authStatus,
        wishlistProducts,
        wishlistLoading,
        wishlistLoaded,
        wishlistError,
        refreshWishlist,
    } = useAuth();

    const isCustomer = authStatus === 'authenticated' && user?.role === 'customer';
    const showLoading = authStatus === 'loading' || (isCustomer && wishlistLoading && !wishlistLoaded);

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.heading}>
                        <span className={styles.icon}><FiHeart aria-hidden="true" /></span>
                        <div>
                            <p className={styles.eyebrow}>Your personal collection</p>
                            <h1>Wishlist</h1>
                            <p>Keep the things you love close by.</p>
                        </div>
                    </div>
                    {isCustomer && (
                        <span className={styles.itemCount}>
                            {wishlistProducts.length} {wishlistProducts.length === 1 ? 'saved item' : 'saved items'}
                        </span>
                    )}
                </header>

                {showLoading ? (
                    <div className={styles.grid} aria-label="Loading wishlist">
                        {[1, 2, 3].map((item) => <div className={styles.skeleton} key={item} />)}
                    </div>
                ) : !isCustomer ? (
                    <section className={styles.empty}>
                        <FiHeart aria-hidden="true" />
                        <h2>{authStatus === 'authenticated' ? 'Customer account required' : 'Sign in to see your wishlist'}</h2>
                        <p>{authStatus === 'authenticated'
                            ? 'Wishlist features are available to customer accounts.'
                            : 'Save your favorite finds and come back to them anytime.'}</p>
                        <Link className={styles.primaryLink} href={authStatus === 'authenticated' ? '/' : '/login?next=%2Fwishlist'}>
                            {authStatus === 'authenticated' ? 'Back to shop' : 'Sign in'}
                            <FiArrowRight aria-hidden="true" />
                        </Link>
                    </section>
                ) : (
                    <>
                        {wishlistError && (
                            <div className={styles.error} role="alert">
                                <FiAlertCircle aria-hidden="true" />
                                <span>{wishlistError}</span>
                                <button type="button" onClick={() => refreshWishlist().catch(() => {})} disabled={wishlistLoading}>
                                    {wishlistLoading ? 'Retrying…' : 'Try again'}
                                </button>
                            </div>
                        )}
                        {wishlistProducts.length === 0 ? (
                            <section className={styles.empty}>
                                <FiPackage aria-hidden="true" />
                                <h2>Your wishlist is waiting for a favorite</h2>
                                <p>Tap the heart on any product to save it here.</p>
                                <Link className={styles.primaryLink} href="/">
                                    Discover products <FiArrowRight aria-hidden="true" />
                                </Link>
                            </section>
                        ) : (
                            <div className={styles.grid}>
                                {wishlistProducts.map((product, index) => {
                                    const sellerId = getSellerId(product);
                                    return (
                                        <article
                                            className={styles.card}
                                            key={product._id}
                                            style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
                                        >
                                            <div className={styles.image}>
                                                <Link href={`/products/${product._id}`} aria-label={`View ${product.productName}`}>
                                                    {product.images?.[0]?.url
                                                        ? <img src={product.images[0].url} alt={product.productName} loading="lazy" />
                                                        : <FiPackage aria-hidden="true" />}
                                                </Link>
                                                <WishlistButton product={product} returnTo="/wishlist" className={styles.removeAction} />
                                            </div>
                                            <div className={styles.cardBody}>
                                                <Link href={`/products/${product._id}`} className={styles.productName}>{product.productName}</Link>
                                                <p>{product.description}</p>
                                                <div className={styles.cardFooter}>
                                                    <strong>${Number(product.price).toFixed(2)}</strong>
                                                    <span className={product.stock > 0 ? styles.inStock : styles.outOfStock}>
                                                        {product.stock > 0 ? 'In stock' : 'Unavailable'}
                                                    </span>
                                                </div>
                                                <BuyNowButton
                                                    product={product}
                                                    returnTo={`/products/${product._id}`}
                                                    compact
                                                    className={styles.buyNowAction}
                                                />
                                                {sellerId && <Link className={styles.sellerLink} href={`/seller/${sellerId}`}>Visit seller</Link>}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
