'use client';

/* eslint-disable @next/next/no-img-element */

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FiAlertCircle, FiArrowLeft, FiPackage, FiShield, FiTruck } from 'react-icons/fi';
import { productAPIs } from '@/services/product.services';
import BuyNowButton from '@/components/shop/buy-now-button';
import WishlistButton from '@/components/shop/wishlist-button';
import styles from './product-detail.module.scss';

function getErrorMessage(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to load this product.';
}

function getSellerId(product) {
    return typeof product?.seller === 'string' ? product.seller : product?.seller?._id;
}

function getCategoryId(product) {
    return String(product?.category?._id || product?.category || '');
}

function ProductDetailContent() {
    const { id } = useParams();
    const [product, setProduct] = useState(null);
    const [activeImage, setActiveImage] = useState(0);
    const [loadedId, setLoadedId] = useState(null);
    const [error, setError] = useState('');
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [relatedError, setRelatedError] = useState('');

    useEffect(() => {
        let current = true;
        productAPIs.getProductById(id)
            .then((response) => {
                if (current) {
                    if (!response?.product) throw new Error('The product response was invalid.');
                    setProduct(response.product);
                    setActiveImage(0);
                    setError('');
                }
            })
            .catch((requestError) => {
                if (current) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (current) setLoadedId(id);
            });
        productAPIs.getAll()
            .then((response) => {
                if (current && Array.isArray(response?.products)) {
                    setRelatedProducts(response.products);
                    setRelatedError('');
                }
            })
            .catch((requestError) => {
                if (current) setRelatedError(getErrorMessage(requestError));
            });

        return () => {
            current = false;
        };
    }, [id]);

    const loading = loadedId !== id;
    if (loading) {
        return (
            <main className={styles.page} aria-busy="true">
                <div className={styles.skeleton}>
                    <div />
                    <div />
                </div>
            </main>
        );
    }

    if (error || !product) {
        return (
            <main className={styles.page}>
                <div className={styles.notice} role="alert">
                    <FiAlertCircle aria-hidden="true" />
                    <div>
                        <h1>We couldn&apos;t find that product</h1>
                        <p>{error || 'This product may no longer be available.'}</p>
                        <Link href="/" className={styles.backLink}><FiArrowLeft aria-hidden="true" /> Back to the shop</Link>
                    </div>
                </div>
            </main>
        );
    }

    const images = product.images?.filter((image) => image?.url) || [];
    const sellerId = getSellerId(product);
    const image = images[activeImage]?.url;
    const otherProducts = relatedProducts.filter((item) => String(item._id) !== String(product._id));
    const currentCategory = getCategoryId(product);
    const sameCategory = currentCategory
        ? otherProducts.filter((item) => getCategoryId(item) === currentCategory)
        : [];
    const recommendations = [
        ...sameCategory,
        ...otherProducts.filter((item) => !sameCategory.includes(item)),
    ].slice(0, 4);

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}><FiArrowLeft aria-hidden="true" /> Back to the shop</Link>
                <section className={styles.detail} aria-labelledby="product-title">
                    <div className={styles.gallery}>
                        <div className={styles.heroImage}>
                            {image ? <img src={image} alt={product.productName} /> : <FiPackage aria-hidden="true" />}
                            <span className={styles.imageIndex}>{String(activeImage + 1).padStart(2, '0')} / {String(Math.max(images.length, 1)).padStart(2, '0')}</span>
                        </div>
                        {images.length > 1 && (
                            <div className={styles.thumbnails} aria-label="Product images">
                                {images.map((item, index) => (
                                    <button
                                        type="button"
                                        key={item.fileId || item.url}
                                        className={index === activeImage ? styles.thumbnailActive : styles.thumbnail}
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`Show product image ${index + 1}`}
                                        aria-pressed={index === activeImage}
                                    >
                                        <img src={item.url} alt="" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className={styles.information}>
                        <p className={styles.eyebrow}>ShopSphere selection</p>
                        <h1 id="product-title">{product.productName}</h1>
                        <p className={styles.description}>{product.description}</p>
                        <div className={styles.priceRow}>
                            <strong>${Number(product.price).toFixed(2)}</strong>
                            <span className={product.stock > 0 ? styles.inStock : styles.outOfStock}>
                                {product.stock > 0 ? 'In stock' : 'Currently unavailable'}
                            </span>
                        </div>

                        <div className={styles.actions}>
                            <BuyNowButton product={product} returnTo={`/products/${product._id}`} />
                            <WishlistButton product={product} returnTo={`/products/${product._id}`} />
                            <span className={styles.saveLabel}>Save to your wishlist</span>
                        </div>

                        <div className={styles.perks}>
                            <div><FiTruck aria-hidden="true" /><span><strong>Thoughtful delivery</strong><small>Delivery options at checkout</small></span></div>
                            <div><FiShield aria-hidden="true" /><span><strong>Shop with confidence</strong><small>From a verified ShopSphere seller</small></span></div>
                        </div>

                        {sellerId && (
                            <Link href={`/seller/${sellerId}`} className={styles.sellerLink}>
                                Explore the seller <span aria-hidden="true">↗</span>
                            </Link>
                        )}
                    </div>
                </section>

                <section className={styles.related} aria-labelledby="related-products-heading">
                    <header className={styles.relatedHeading}>
                        <div>
                            <p className={styles.eyebrow}>Keep exploring</p>
                            <h2 id="related-products-heading">More to discover</h2>
                        </div>
                        <Link href="/" className={styles.relatedBrowse}>Browse all products <span aria-hidden="true">→</span></Link>
                    </header>
                    {recommendations.length > 0 ? (
                        <div className={styles.relatedGrid}>
                            {recommendations.map((item, index) => (
                                <article className={styles.relatedCard} key={item._id} style={{ animationDelay: `${index * 55}ms` }}>
                                    <Link href={`/products/${item._id}`} className={styles.relatedImage} aria-label={`View ${item.productName}`}>
                                        {item.images?.[0]?.url
                                            ? <img src={item.images[0].url} alt={item.productName} loading="lazy" />
                                            : <FiPackage aria-hidden="true" />}
                                    </Link>
                                    <div className={styles.relatedInfo}>
                                        <Link href={`/products/${item._id}`} className={styles.relatedName}>{item.productName}</Link>
                                        <div className={styles.relatedActions}>
                                            <strong>${Number(item.price).toFixed(2)}</strong>
                                            <BuyNowButton product={item} returnTo={`/products/${item._id}`} compact />
                                        </div>
                                        <WishlistButton product={item} returnTo={`/products/${item._id}`} className={styles.relatedHeart} />
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : relatedError ? (
                        <p className={styles.relatedNotice} role="status">Recommendations are temporarily unavailable.</p>
                    ) : (
                        <div className={styles.relatedSkeleton} aria-label="Loading recommendations">
                            {[0, 1, 2, 3].map((item) => <span key={item} />)}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

export default function ProductDetailPage() {
    return (
        <Suspense fallback={<main className={styles.page} aria-busy="true"><div className={styles.skeleton}><div /><div /></div></main>}>
            <ProductDetailContent />
        </Suspense>
    );
}
