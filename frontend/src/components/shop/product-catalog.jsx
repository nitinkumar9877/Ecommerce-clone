'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FiAlertCircle, FiPackage, FiSearch } from 'react-icons/fi';
import { categoryAPIs } from '@/services/catalog.services';
import { productAPIs } from '@/services/product.services';
import BuyNowButton from './buy-now-button';
import WishlistButton from './wishlist-button';
import styles from './product-catalog.module.scss';

function getError(error) {
    const data = error.response?.data;
    return data?.message || data?.error || error.message || 'Unable to load the shop.';
}

function categoryId(product) {
    return product.category?._id || product.category;
}

function sellerId(product) {
    return typeof product.seller === 'string' ? product.seller : product.seller?._id;
}

export default function ProductCatalog() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        Promise.all([productAPIs.getAll(), categoryAPIs.getAll()])
            .then(([productResult, categoryResult]) => {
                if (!active) return;
                setProducts(productResult.products || []);
                setCategories(categoryResult.data || []);
            })
            .catch((requestError) => {
                if (active) setError(getError(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const visibleProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        return products.filter((product) => {
            const matchesCategory = selectedCategory === 'all' || String(categoryId(product)) === selectedCategory;
            const matchesSearch = !query ||
                product.productName?.toLowerCase().includes(query) ||
                product.description?.toLowerCase().includes(query);
            return matchesCategory && matchesSearch;
        });
    }, [products, search, selectedCategory]);

    return (
        <section className={styles.section} aria-labelledby="products-heading">
            <div className={styles.container}>
                <header className={styles.header}>
                    <div>
                        <p className={styles.eyebrow}>Shop the collection</p>
                        <h2 id="products-heading">Find your next favorite</h2>
                        <p className={styles.subtitle}>Browse products picked for everyday living.</p>
                    </div>
                    <label className={styles.search}>
                        <FiSearch aria-hidden="true" />
                        <span className={styles.visuallyHidden}>Search products</span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search products..."
                        />
                    </label>
                </header>

                {categories.length > 0 && (
                    <nav className={styles.categories} aria-label="Filter products by category">
                        <button
                            className={selectedCategory === 'all' ? styles.categoryActive : styles.category}
                            type="button"
                            onClick={() => setSelectedCategory('all')}
                        >
                            All products
                        </button>
                        {categories.map((category) => (
                            <button
                                className={selectedCategory === category._id ? styles.categoryActive : styles.category}
                                type="button"
                                key={category._id}
                                onClick={() => setSelectedCategory(category._id)}
                            >
                                {category.categoryType}
                            </button>
                        ))}
                    </nav>
                )}

                {error && <div className={styles.error} role="alert"><FiAlertCircle aria-hidden="true" /> {error}</div>}
                {loading ? (
                    <div className={styles.grid} aria-label="Loading products">
                        {[1, 2, 3, 4].map((item) => <div className={styles.skeleton} key={item} />)}
                    </div>
                ) : visibleProducts.length === 0 ? (
                    <div className={styles.empty}>
                        <FiPackage aria-hidden="true" />
                        <h3>{products.length ? 'No matching products' : 'Products are on the way'}</h3>
                        <p>{products.length ? 'Try another category or search term.' : 'Check back soon for new products.'}</p>
                    </div>
                ) : (
                    <div className={styles.grid}>
                        {visibleProducts.map((product, index) => {
                            const category = categories.find((item) => item._id === String(categoryId(product)));
                            return (
                                <article className={styles.card} key={product._id} data-product-card={product._id} style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}>
                                    <div className={styles.image}>
                                        <Link
                                            className={styles.productImageLink}
                                            href={`/products/${product._id}`}
                                            aria-label={`View ${product.productName}`}
                                            data-product-image={product._id}
                                        >
                                            {product.images?.[0]?.url ? (
                                                <img src={product.images[0].url} alt={product.productName} loading="lazy" />
                                            ) : <FiPackage aria-hidden="true" />}
                                        </Link>
                                        <WishlistButton
                                            product={product}
                                            returnTo={`/products/${product._id}`}
                                            className={styles.wishlistAction}
                                        />
                                        {product.stock <= 0 && <span className={styles.outOfStock}>Out of stock</span>}
                                    </div>
                                    <div className={styles.cardBody}>
                                        <span className={styles.productCategory}>{category?.categoryType || 'Shop favorite'}</span>
                                        <h3><Link href={`/products/${product._id}`}>{product.productName}</Link></h3>
                                        <p>{product.description}</p>
                                        {sellerId(product) && (
                                            <Link className={styles.sellerLink} href={`/seller/${sellerId(product)}`}>
                                                Visit seller
                                            </Link>
                                        )}
                                        <div className={styles.cardFooter}>
                                            <strong>${Number(product.price).toFixed(2)}</strong>
                                            <span>{product.stock > 0 ? 'In stock' : 'Unavailable'}</span>
                                        </div>
                                        <BuyNowButton
                                            product={product}
                                            returnTo={`/products/${product._id}`}
                                            compact
                                            className={styles.buyNowAction}
                                        />
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}
