'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
    FiAlertCircle,
    FiBox,
    FiCheckCircle,
    FiEdit2,
    FiFilter,
    FiPlus,
    FiRefreshCw,
    FiSearch,
    FiTrash2,
} from 'react-icons/fi';
import { useSeller } from '@/context/seller-context';
import { productAPIs } from '@/services/product.services';
import styles from '@/components/styles/seller/seller-products.module.scss';

function getError(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to complete this product request.';
}

function formatMoney(value) {
    return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
    }).format(Number(value) || 0);
}

function getCategoryId(product) {
    return String(product.category?._id || product.category || '');
}

export default function SellerProductList() {
    const {
        products,
        categories,
        error: loadError,
        loading,
        refreshing,
        refreshSellerData,
        removeProduct,
    } = useSeller();
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const [busyId, setBusyId] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const visibleProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        return products.filter((product) => {
            const matchesSearch = !query || product.productName?.toLowerCase().includes(query);
            const matchesCategory = category === 'all' || getCategoryId(product) === category;
            return matchesSearch && matchesCategory;
        });
    }, [products, search, category]);

    const activeCount = products.filter((product) => product.isActive === true).length;

    const deleteProduct = async (product) => {
        if (!window.confirm(`Delete "${product.productName}"? This cannot be undone.`)) return;
        setBusyId(product._id);
        setError('');
        setSuccess('');
        try {
            await productAPIs.delete(product._id);
            removeProduct(product._id);
            setSuccess(`${product.productName} was deleted.`);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusyId('');
        }
    };

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.pageHeader} data-seller-reveal>
                    <div>
                        <p className={styles.eyebrow}>Seller studio <span>/</span> Catalog</p>
                        <h1>Manage your products</h1>
                        <p className={styles.subtitle}>Keep listings, stock, and visibility up to date from one place.</p>
                    </div>
                    <div className={styles.headerActions}>
                        <button
                            className={styles.refreshButton}
                            type="button"
                            onClick={refreshSellerData}
                            disabled={refreshing}
                        >
                            <FiRefreshCw className={refreshing ? styles.spinning : ''} aria-hidden="true" />
                            Refresh
                        </button>
                        <Link className={styles.addButton} href="/me-seller/products/new">
                            <FiPlus aria-hidden="true" /> Add product
                        </Link>
                    </div>
                </header>

                <section className={styles.summaryGrid} aria-label="Product summary">
                    <article className={styles.summaryCard} data-seller-reveal>
                        <span className={styles.summaryIcon}><FiBox aria-hidden="true" /></span>
                        <div><small>Active listings</small><strong>{loading ? '—' : activeCount}</strong></div>
                    </article>
                    <article className={styles.summaryCard} data-seller-reveal>
                        <span className={`${styles.summaryIcon} ${styles.activeIcon}`}><FiCheckCircle aria-hidden="true" /></span>
                        <div><small>Categories</small><strong>{loading ? '—' : categories.length}</strong></div>
                    </article>
                </section>

                {(error || loadError) && (
                    <div className={styles.alert} role="alert">
                        <FiAlertCircle aria-hidden="true" />
                        <span>{error || loadError}</span>
                        {loadError && <button type="button" onClick={refreshSellerData}>Retry</button>}
                    </div>
                )}
                {success && <div className={styles.success} role="status">{success}</div>}

                <section className={styles.catalog} aria-labelledby="catalog-title" data-seller-reveal>
                    <div className={styles.catalogHeading}>
                        <div>
                            <p className={styles.eyebrow}>Your inventory</p>
                            <h2 id="catalog-title">Product listings</h2>
                        </div>
                        <span className={styles.resultCount}>{visibleProducts.length} shown</span>
                    </div>

                    <div className={styles.filters}>
                        <label className={styles.searchField}>
                            <FiSearch aria-hidden="true" />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search product names"
                                aria-label="Search product names"
                            />
                        </label>
                        <label className={styles.selectField}>
                            <FiFilter aria-hidden="true" />
                            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
                                <option value="all">All categories</option>
                                {categories.map((item) => <option key={item._id} value={item._id}>{item.categoryType}</option>)}
                            </select>
                        </label>
                    </div>

                    {loading && products.length === 0 ? (
                        <div className={styles.skeletonList} role="status" aria-label="Loading products">
                            {[0, 1, 2].map((item) => <div className={styles.skeletonRow} key={item} />)}
                        </div>
                    ) : visibleProducts.length === 0 ? (
                        <div className={styles.emptyState}>
                            <span><FiBox aria-hidden="true" /></span>
                            <h3>{products.length ? 'No matching products' : 'No products in your catalog yet'}</h3>
                            <p>{products.length ? 'Try another search or filter.' : 'Create your first listing to get your store started.'}</p>
                            {!products.length && <Link className={styles.addButton} href="/me-seller/products/new"><FiPlus aria-hidden="true" /> Add a product</Link>}
                        </div>
                    ) : (
                        <div className={styles.productList}>
                            {visibleProducts.map((product, index) => {
                                const categoryName = product.category?.categoryType
                                    || categories.find((item) => String(item._id) === getCategoryId(product))?.categoryType
                                    || 'Uncategorized';
                                const isBusy = busyId === product._id;
                                return (
                                    <article
                                        className={styles.productRow}
                                        data-seller-reveal
                                        key={product._id}
                                        style={{ '--seller-delay': `${(index % 6) * 45}ms` }}
                                    >
                                        <div className={styles.productImage}>
                                            {product.images?.[0]?.url
                                                ? <img src={product.images[0].url} alt={product.productName || 'Product'} />
                                                : <FiBox aria-hidden="true" />}
                                        </div>
                                        <div className={styles.productDetails}>
                                            <div className={styles.productTitleLine}>
                                                <h3>{product.productName}</h3>
                                                <span className={styles.activeBadge}><i /> Active</span>
                                            </div>
                                            <p>{categoryName} <span>·</span> {Number(product.stock) || 0} in stock</p>
                                            <strong>{formatMoney(product.price)}</strong>
                                        </div>
                                        <div className={styles.productActions}>
                                            <Link className={styles.editButton} href={`/me-seller/products/${product._id}`}>
                                                <FiEdit2 aria-hidden="true" /> Edit
                                            </Link>
                                            <button
                                                className={styles.deleteButton}
                                                type="button"
                                                onClick={() => deleteProduct(product)}
                                                disabled={isBusy}
                                                aria-label={`Delete ${product.productName}`}
                                            >
                                                <FiTrash2 aria-hidden="true" />
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
