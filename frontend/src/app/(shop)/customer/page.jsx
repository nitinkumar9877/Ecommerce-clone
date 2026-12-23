'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiArrowRight, FiHeart, FiPackage, FiShoppingBag, FiUser } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import BuyNowButton from '@/components/shop/buy-now-button';
import WishlistButton from '@/components/shop/wishlist-button';
import styles from './customer-dashboard.module.scss';

export default function CustomerDashboardPage() {
    const router = useRouter();
    const {
        user,
        authStatus,
        wishlistProducts,
        wishlistLoading,
        cartCount,
        cartLoading,
    } = useAuth();

    useEffect(() => {
        if (authStatus === 'unauthenticated') {
            router.replace('/login?next=%2Fcustomer');
        } else if (authStatus === 'authenticated' && user?.role !== 'customer') {
            router.replace(user?.role === 'admin' ? '/admin' : '/me-seller');
        }
    }, [authStatus, user?.role, router]);

    if (authStatus !== 'authenticated' || user?.role !== 'customer') {
        return (
            <main className={styles.page} aria-busy={authStatus === 'loading'}>
                <div className={styles.loadingState}>Preparing your shopping space…</div>
            </main>
        );
    }

    const previewProducts = wishlistProducts.slice(0, 3);

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <section className={styles.hero}>
                    <div className={styles.heroCopy}>
                        <span className={styles.eyebrow}>Your ShopSphere</span>
                        <h1>Welcome back, {user.name?.split(/\s+/)[0] || user.username}.</h1>
                        <p>Your favorite finds, shopping bag, and account details are all right here.</p>
                        <Link className={styles.shopButton} href="/">
                            Discover something new <FiArrowRight aria-hidden="true" />
                        </Link>
                    </div>
                    <div className={styles.heroArt} aria-hidden="true">
                        <span className={styles.orbit} />
                        <span className={styles.bag}><FiShoppingBag /></span>
                        <span className={styles.sparkle}>✦</span>
                        <span className={styles.sparkleSmall}>✧</span>
                    </div>
                    <div className={styles.heroGlow} />
                </section>

                <section className={styles.summary} aria-label="Your shopping overview">
                    <Link href="/customer/orders" className={styles.summaryCard}>
                        <span className={`${styles.summaryIcon} ${styles.orderIcon}`}><FiPackage aria-hidden="true" /></span>
                        <span><small>Purchases</small><strong>My orders</strong></span>
                        <FiArrowRight className={styles.summaryArrow} aria-hidden="true" />
                    </Link>
                    <Link href="/wishlist" className={styles.summaryCard}>
                        <span className={`${styles.summaryIcon} ${styles.heartIcon}`}><FiHeart aria-hidden="true" /></span>
                        <span><small>Saved favorites</small><strong>{wishlistLoading ? '…' : wishlistProducts.length}</strong></span>
                        <FiArrowRight className={styles.summaryArrow} aria-hidden="true" />
                    </Link>
                    <Link href="/cart" className={styles.summaryCard}>
                        <span className={`${styles.summaryIcon} ${styles.bagIcon}`}><FiShoppingBag aria-hidden="true" /></span>
                        <span><small>Shopping bag</small><strong>{cartLoading ? '…' : cartCount}</strong></span>
                        <FiArrowRight className={styles.summaryArrow} aria-hidden="true" />
                    </Link>
                    <Link href="/profile" className={styles.summaryCard}>
                        <span className={`${styles.summaryIcon} ${styles.userIcon}`}><FiUser aria-hidden="true" /></span>
                        <span><small>Account</small><strong>Profile</strong></span>
                        <FiArrowRight className={styles.summaryArrow} aria-hidden="true" />
                    </Link>
                </section>

                <section className={styles.favorites} aria-labelledby="favorites-heading">
                    <header className={styles.sectionHeader}>
                        <div>
                            <p className={styles.eyebrow}>Picked by you</p>
                            <h2 id="favorites-heading">Your saved favorites</h2>
                        </div>
                        <Link href="/wishlist" className={styles.viewAll}>View wishlist <FiArrowRight aria-hidden="true" /></Link>
                    </header>

                    {previewProducts.length === 0 ? (
                        <div className={styles.emptyState}>
                            <span><FiHeart aria-hidden="true" /></span>
                            <div>
                                <h3>Your next favorite is one heart away</h3>
                                <p>Save products as you browse and they&apos;ll be ready for you here.</p>
                            </div>
                            <Link href="/" className={styles.browseButton}>Browse products <FiArrowRight aria-hidden="true" /></Link>
                        </div>
                    ) : (
                        <div className={styles.productGrid}>
                            {previewProducts.map((product, index) => (
                                <article className={styles.productCard} key={product._id} style={{ animationDelay: `${index * 70}ms` }}>
                                    <div className={styles.productImage}>
                                        <Link href={`/products/${product._id}`} aria-label={`View ${product.productName}`}>
                                            {product.images?.[0]?.url
                                                ? <img src={product.images[0].url} alt={product.productName} loading="lazy" />
                                                : <FiShoppingBag aria-hidden="true" />}
                                        </Link>
                                        <WishlistButton product={product} returnTo="/customer" className={styles.heartAction} />
                                    </div>
                                    <div className={styles.productInfo}>
                                        <Link href={`/products/${product._id}`} className={styles.productName}>{product.productName}</Link>
                                        <div className={styles.productBottom}>
                                            <strong>${Number(product.price).toFixed(2)}</strong>
                                            <BuyNowButton product={product} returnTo={`/products/${product._id}`} compact />
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
