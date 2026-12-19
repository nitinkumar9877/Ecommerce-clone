'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
    FiAlertCircle,
    FiArrowLeft,
    FiCheckCircle,
    FiPackage,
    FiShoppingBag,
    FiUser,
} from 'react-icons/fi';
import { sellerAPIs } from '@/services/seller.services';
import styles from '@/components/styles/seller/seller-public-profile.module.scss';

function getError(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to load this seller.';
}

function formatMoney(value) {
    return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
    }).format(Number(value) || 0);
}

export default function SellerPublicProfile({ sellerId }) {
    const [profile, setProfile] = useState({
        sellerId: null,
        seller: null,
        products: [],
        error: '',
    });

    useEffect(() => {
        let active = true;
        Promise.all([
            sellerAPIs.getById(sellerId),
            sellerAPIs.getActiveProductsOfSeller(sellerId),
        ])
            .then(([sellerResult, productResult]) => {
                if (!sellerResult?.seller) {
                    throw new Error('Seller profile was not included in the response.');
                }
                if (!Array.isArray(productResult?.products)) {
                    throw new Error('The active product response was invalid.');
                }
                if (active) {
                    setProfile({
                        sellerId,
                        seller: sellerResult.seller,
                        products: productResult.products,
                        error: '',
                    });
                }
            })
            .catch((requestError) => {
                if (active) {
                    setProfile({ sellerId, seller: null, products: [], error: getError(requestError) });
                }
            });

        return () => {
            active = false;
        };
    }, [sellerId]);

    const loading = profile.sellerId !== sellerId;
    const seller = loading ? null : profile.seller;
    const error = loading ? '' : profile.error;

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <Link className={styles.backLink} href="/">
                    <FiArrowLeft aria-hidden="true" /> Back to shop
                </Link>

                {loading ? (
                    <section className={styles.loadingCard} aria-live="polite">
                        <span className={styles.loadingIcon}><FiUser aria-hidden="true" /></span>
                        <p>Loading seller storefront...</p>
                    </section>
                ) : error ? (
                    <section className={styles.errorCard} role="alert">
                        <FiAlertCircle aria-hidden="true" />
                        <div>
                            <h1>Storefront unavailable</h1>
                            <p>{error}</p>
                            <Link className={styles.shopLink} href="/">Continue shopping</Link>
                        </div>
                    </section>
                ) : (
                    <>
                        <section className={styles.storeHero}>
                            <div className={styles.cover}>
                                <span className={styles.coverOrb} />
                                <span className={styles.coverLabel}><FiShoppingBag aria-hidden="true" /> Seller storefront</span>
                            </div>
                            <div className={styles.heroBody}>
                                <div className={styles.identity}>
                                    <span className={styles.avatar}>
                                        {(seller?.name || seller?.username || 'S').slice(0, 1).toUpperCase()}
                                    </span>
                                    <div>
                                        <p className={styles.eyebrow}>ShopSphere seller</p>
                                        <h1>{seller.name || seller.username}</h1>
                                        <p className={styles.username}>@{seller.username}</p>
                                    </div>
                                    <span className={styles.approvedBadge}>
                                        <FiCheckCircle aria-hidden="true" /> Approved seller
                                    </span>
                                </div>
                                <div className={styles.storeSummary}>
                                    <p>This seller is approved and active on the ShopSphere marketplace.</p>
                                    <span><FiPackage aria-hidden="true" /> {profile.products.length} active {profile.products.length === 1 ? 'product' : 'products'}</span>
                                </div>
                            </div>
                        </section>

                        <section className={styles.catalog} aria-labelledby="seller-products-title">
                            <div className={styles.catalogHeading}>
                                <div>
                                    <p className={styles.eyebrow}>Explore this store</p>
                                    <h2 id="seller-products-title">Active products</h2>
                                </div>
                                <span>{profile.products.length} listings</span>
                            </div>
                            {profile.products.length ? (
                                <div className={styles.productGrid}>
                                    {profile.products.map((product, index) => (
                                        <article className={styles.productCard} key={product._id} style={{ '--product-delay': `${(index % 6) * 55}ms` }}>
                                            <div className={styles.productImage}>
                                                {product.images?.[0]?.url
                                                    ? <img src={product.images[0].url} alt={product.productName || 'Product'} />
                                                    : <FiPackage aria-hidden="true" />}
                                            </div>
                                            <div className={styles.productInfo}>
                                                <h3>{product.productName}</h3>
                                                <p>{Number(product.stock) > 0 ? `${product.stock} in stock` : 'Currently out of stock'}</p>
                                                <strong>{formatMoney(product.price)}</strong>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className={styles.emptyState}>
                                    <span><FiPackage aria-hidden="true" /></span>
                                    <h3>No active products right now</h3>
                                    <p>Check back later to see this seller’s latest products.</p>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}
