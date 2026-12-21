'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import {
    FiAlertCircle,
    FiArrowUpRight,
    FiBox,
    FiCalendar,
    FiCheckCircle,
    FiEye,
    FiMail,
    FiPackage,
    FiPhone,
    FiPlus,
    FiRefreshCw,
    FiShoppingBag,
    FiTrendingUp,
} from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import { useSeller } from '@/context/seller-context';
import styles from '@/components/styles/seller/sellerProfile.module.scss';

const formatMoney = (value) => new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
}).format(value || 0);

const formatDate = (value) => {
    if (!value) return 'Unavailable';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Unavailable';
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const getCategoryId = (product) => String(product.category?._id || product.category || '');

export default function SellerDashboard() {
    const { user } = useAuth();
    const {
        products,
        categories,
        error,
        loading,
        refreshing,
        refreshSellerData,
    } = useSeller();
    const displayName = user?.name || user?.username || 'Seller';
    const initials = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
    const activeProducts = products.filter((product) => product.isActive === true);
    const inventoryUnits = activeProducts.reduce((total, product) => total + Math.max(0, Number(product.stock) || 0), 0);
    const lowStockCount = activeProducts.filter((product) => Number.isFinite(Number(product.stock)) && Number(product.stock) <= 5).length;
    const healthyStockCount = activeProducts.length - lowStockCount;
    const healthyStockPercent = activeProducts.length
        ? Math.round((healthyStockCount / activeProducts.length) * 100)
        : 0;
    const activeListedPrice = activeProducts.reduce((total, product) => total + (Number(product.price) || 0), 0);
    const categoryCounts = categories
        .map((category) => ({
            ...category,
            count: activeProducts.filter((product) => getCategoryId(product) === String(category._id)).length,
        }))
        .filter((category) => category.count > 0)
        .sort((first, second) => second.count - first.count)
        .slice(0, 4);
    const largestCategoryCount = categoryCounts[0]?.count || 1;
    const approvalStatus = user?.isApproved === true ? 'Approved' : 'Pending review';
    const recentProducts = [...activeProducts]
        .sort((first, second) => new Date(second.updatedAt || 0) - new Date(first.updatedAt || 0))
        .slice(0, 4);

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.intro} data-seller-reveal>
                    <div>
                        <p className={styles.eyebrow}>Seller studio <span>/</span> Overview</p>
                        <h1>Good to see you, {displayName.split(/\s+/)[0]}</h1>
                        <p className={styles.introCopy}>Your store at a glance. Keep your catalog fresh and ready for customers.</p>
                    </div>
                    <button
                        className={styles.refreshButton}
                        type="button"
                        onClick={refreshSellerData}
                        disabled={refreshing}
                    >
                        <FiRefreshCw className={refreshing ? styles.spinning : ''} aria-hidden="true" />
                        {refreshing ? 'Refreshing' : 'Refresh data'}
                    </button>
                </header>

                {error && (
                    <div className={styles.alert} role="alert">
                        <FiAlertCircle aria-hidden="true" />
                        <span>{error}</span>
                        <button type="button" onClick={refreshSellerData}>Try again</button>
                    </div>
                )}

                <section className={styles.profileHero} aria-labelledby="seller-profile-title" data-seller-reveal>
                    <div className={styles.cover}>
                        <span className={styles.coverOrb} />
                        <span className={styles.coverCaption}><FiShoppingBag aria-hidden="true" /> Your storefront</span>
                    </div>
                    <div className={styles.heroBody}>
                        <div className={styles.identity}>
                            <div className={styles.avatar} aria-hidden="true">{initials}</div>
                            <div className={styles.identityCopy}>
                                <span className={styles.eyebrow}>Seller account</span>
                                <h2 id="seller-profile-title">{displayName}</h2>
                                <p>@{user?.username || 'seller'} <span>·</span> ShopSphere marketplace</p>
                            </div>
                            <span className={`${styles.statusBadge} ${user?.isApproved ? styles.approved : styles.pending}`}>
                                {user?.isApproved ? <FiCheckCircle aria-hidden="true" /> : <FiAlertCircle aria-hidden="true" />}
                                {approvalStatus}
                            </span>
                        </div>

                        <p className={styles.storeDescription}>
                            {user?.isApproved
                                ? 'Your account is approved. Active products are ready to be discovered in the marketplace.'
                                : 'Your seller account is awaiting approval. Product visibility follows your account permissions.'}
                        </p>

                        <div className={styles.profileDetails}>
                            <div className={styles.profileDetail}>
                                <FiMail aria-hidden="true" />
                                <span><small>Email</small><strong>{user?.email || 'Not provided'}</strong></span>
                            </div>
                            <div className={styles.profileDetail}>
                                <FiPhone aria-hidden="true" />
                                <span><small>Phone</small><strong>{user?.phoneNum || 'Not provided'}</strong></span>
                            </div>
                            <div className={styles.profileDetail}>
                                <FiCalendar aria-hidden="true" />
                                <span><small>Member since</small><strong>{formatDate(user?.createdAt)}</strong></span>
                            </div>
                        </div>

                        <div className={styles.heroActions}>
                            {user?._id && user.isApproved === true && user.isActive === true && (
                                <Link className={styles.tertiaryButton} href={`/seller/${user._id}`}>
                                    <FiEye aria-hidden="true" /> Preview store
                                </Link>
                            )}
                            <Link className={styles.primaryButton} href="/me-seller/products/new">
                                <FiPlus aria-hidden="true" /> Add a product
                            </Link>
                        </div>
                    </div>
                </section>

                <section className={styles.metrics} aria-label="Store catalog metrics">
                    <article className={styles.metricCard} data-seller-reveal style={{ '--seller-delay': '40ms' }}>
                        <span className={`${styles.metricIcon} ${styles.purpleIcon}`}><FiBox aria-hidden="true" /></span>
                        <div><small>Active listings</small><strong>{loading ? '—' : activeProducts.length}</strong><span>Visible catalog items</span></div>
                        <FiArrowUpRight className={styles.metricArrow} aria-hidden="true" />
                    </article>
                    <article className={styles.metricCard} data-seller-reveal style={{ '--seller-delay': '100ms' }}>
                        <span className={`${styles.metricIcon} ${styles.greenIcon}`}><FiCheckCircle aria-hidden="true" /></span>
                        <div><small>Categories used</small><strong>{loading ? '—' : categoryCounts.length}</strong><span>With active listings</span></div>
                        <FiArrowUpRight className={styles.metricArrow} aria-hidden="true" />
                    </article>
                    <article className={styles.metricCard} data-seller-reveal style={{ '--seller-delay': '160ms' }}>
                        <span className={`${styles.metricIcon} ${styles.amberIcon}`}><FiPackage aria-hidden="true" /></span>
                        <div><small>Units in stock</small><strong>{loading ? '—' : inventoryUnits}</strong><span>{lowStockCount} low-stock listings</span></div>
                        <FiArrowUpRight className={styles.metricArrow} aria-hidden="true" />
                    </article>
                    <article className={styles.metricCard} data-seller-reveal style={{ '--seller-delay': '220ms' }}>
                        <span className={`${styles.metricIcon} ${styles.tealIcon}`}><FiTrendingUp aria-hidden="true" /></span>
                        <div><small>Active listed prices</small><strong>{loading ? '—' : formatMoney(activeListedPrice)}</strong><span>Sum of active item prices</span></div>
                        <FiArrowUpRight className={styles.metricArrow} aria-hidden="true" />
                    </article>
                </section>

                <section className={styles.catalogSection} aria-labelledby="recent-products-title" data-seller-reveal>
                    <div className={styles.sectionHeading}>
                        <div>
                            <p className={styles.eyebrow}>Your catalog</p>
                            <h2 id="recent-products-title">Recently updated products</h2>
                        </div>
                        <Link className={styles.textLink} href="/me-seller/products">Manage all products <FiArrowUpRight aria-hidden="true" /></Link>
                    </div>

                    {loading && products.length === 0 ? (
                        <div className={styles.productGrid} aria-label="Loading products" aria-busy="true">
                            {[0, 1, 2, 3].map((item) => <div className={styles.productSkeleton} key={item} />)}
                        </div>
                    ) : recentProducts.length === 0 ? (
                        <div className={styles.emptyState}>
                            <span><FiBox aria-hidden="true" /></span>
                            <h3>Your catalog is ready for its first product</h3>
                            <p>Create a listing to start building your storefront.</p>
                            <Link className={styles.primaryButton} href="/me-seller/products/new"><FiPlus aria-hidden="true" /> Create a product</Link>
                        </div>
                    ) : (
                        <div className={styles.productGrid}>
                            {recentProducts.map((product, index) => {
                                const categoryName = product.category?.categoryType
                                    || categories.find((category) => String(category._id) === getCategoryId(product))?.categoryType
                                    || 'Uncategorized';
                                return (
                                    <article
                                        className={styles.productCard}
                                        data-seller-reveal
                                        key={product._id}
                                        style={{ '--seller-delay': `${(index % 4) * 55}ms` }}
                                    >
                                        <Link className={styles.productImage} href={`/me-seller/products/${product._id}`} aria-label={`Edit ${product.productName}`}>
                                            {product.images?.[0]?.url
                                                ? <img src={product.images[0].url} alt={product.productName || 'Product'} />
                                                : <FiBox aria-hidden="true" />}
                                            <span className={product.isActive ? styles.productActive : styles.productInactive}>
                                                {product.isActive ? 'Active' : 'Paused'}
                                            </span>
                                        </Link>
                                        <div className={styles.productInfo}>
                                            <span>{categoryName}</span>
                                            <h3>{product.productName}</h3>
                                            <div className={styles.productBottom}>
                                                <strong>{formatMoney(Number(product.price) || 0)}</strong>
                                                <small>{Number(product.stock) || 0} in stock</small>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className={styles.insightGrid} aria-label="Catalog insights">
                    <article className={styles.insightCard} data-seller-reveal>
                        <div className={styles.sectionHeading}>
                            <div><p className={styles.eyebrow}>Inventory</p><h2>Stock health</h2></div>
                            <span className={styles.insightIcon}><FiTrendingUp aria-hidden="true" /></span>
                        </div>
                        <div className={styles.healthSummary}>
                            <strong>{healthyStockPercent}%</strong>
                            <span>of active products have healthy stock</span>
                        </div>
                        <div
                            className={styles.progressTrack}
                            role="progressbar"
                            aria-label="Products with healthy stock"
                            aria-valuemin="0"
                            aria-valuemax={activeProducts.length || 1}
                            aria-valuenow={healthyStockCount}
                        >
                            <span style={{ width: `${healthyStockPercent}%` }} />
                        </div>
                        <div className={styles.healthLegend}>
                            <span><i className={styles.activeDot} /> {healthyStockCount} healthy stock</span>
                            <span><i className={styles.pausedDot} /> {lowStockCount} low stock</span>
                        </div>
                        <p className={styles.insightFootnote}>Products with 5 or fewer units are marked as low stock.</p>
                    </article>

                    <article className={styles.insightCard} data-seller-reveal>
                        <div className={styles.sectionHeading}>
                            <div><p className={styles.eyebrow}>Product mix</p><h2>Top categories</h2></div>
                            <span className={styles.insightIcon}><FiShoppingBag aria-hidden="true" /></span>
                        </div>
                        {categoryCounts.length ? (
                            <div className={styles.categoryList}>
                                {categoryCounts.map((category) => (
                                    <div className={styles.categoryRow} key={category._id}>
                                        <div><span>{category.categoryType}</span><strong>{category.count}</strong></div>
                                        <div className={styles.categoryTrack}>
                                            <span style={{ width: `${(category.count / largestCategoryCount) * 100}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className={styles.insightFootnote}>Category activity will appear here once you add products.</p>
                        )}
                        <Link className={styles.textLink} href="/me-seller/products">Explore catalog <FiArrowUpRight aria-hidden="true" /></Link>
                    </article>
                </section>
            </div>
        </main>
    );
}
