'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { FiAlertCircle, FiEdit2, FiImage, FiPlus, FiRefreshCw } from 'react-icons/fi';
import { bannerAPIs } from '@/services/banner.services';
import styles from './banner-manager.module.scss';

function getError(error) {
    const data = error.response?.data;
    return data?.message || data?.error || error.message || 'Unable to load banners.';
}

export default function BannerManager() {
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadBanners = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await bannerAPIs.getAll();
            setBanners(Array.isArray(result.data) ? result.data : []);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        bannerAPIs.getAll()
            .then((result) => {
                if (!active) return;
                setBanners(Array.isArray(result.data) ? result.data : []);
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

    const publishedCount = banners.filter((banner) => banner.status === 'published').length;
    const atLimit = banners.length >= 5;

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.header}>
                    <div>
                        <p className={styles.eyebrow}>Homepage</p>
                        <h1>Banner management</h1>
                        <p className={styles.subtitle}>Manage the banners shown to your shoppers.</p>
                    </div>
                    {loading ? (
                        <button className={styles.limitButton} type="button" disabled>
                            Loading banners...
                        </button>
                    ) : atLimit ? (
                        <button className={styles.limitButton} type="button" disabled>
                            <FiImage aria-hidden="true" />
                            Banner limit reached
                        </button>
                    ) : error ? (
                        <button className={styles.limitButton} type="button" disabled>
                            Unable to check banner limit
                        </button>
                    ) : (
                        <Link className={styles.createButton} href="/banners/new">
                            <FiPlus aria-hidden="true" />
                            Create new banner
                        </Link>
                    )}
                </header>

                <section className={styles.stats} aria-label="Banner summary">
                    <div className={styles.statCard}>
                        <span className={styles.statIcon}><FiImage aria-hidden="true" /></span>
                        <div>
                            <span className={styles.statLabel}>Total banners</span>
                            <strong>{loading ? '—' : `${banners.length} / 5`}</strong>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <span className={`${styles.statIcon} ${styles.publishedIcon}`} />
                        <div>
                            <span className={styles.statLabel}>Published</span>
                            <strong>{loading ? '—' : publishedCount}</strong>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <span className={`${styles.statIcon} ${styles.draftIcon}`} />
                        <div>
                            <span className={styles.statLabel}>Drafts</span>
                            <strong>{loading ? '—' : banners.length - publishedCount}</strong>
                        </div>
                    </div>
                </section>

                {error && (
                    <div className={styles.error} role="alert">
                        <FiAlertCircle aria-hidden="true" />
                        <span>{error}</span>
                        <button type="button" onClick={loadBanners}>
                            <FiRefreshCw aria-hidden="true" /> Try again
                        </button>
                    </div>
                )}

                <section className={styles.bannerSection}>
                    <div className={styles.sectionHeading}>
                        <div>
                            <h2>All banners</h2>
                            <p>Published banners are visible on the storefront.</p>
                        </div>
                        {!loading && <span className={styles.count}>{banners.length} of 5</span>}
                    </div>

                    {loading ? (
                        <div className={styles.loadingList} aria-label="Loading banners">
                            {[1, 2, 3].map((item) => <div className={styles.skeleton} key={item} />)}
                        </div>
                    ) : error && banners.length === 0 ? null : banners.length === 0 ? (
                        <div className={styles.empty}>
                            <span className={styles.emptyIcon}><FiImage aria-hidden="true" /></span>
                            <h3>No banners yet</h3>
                            <p>Create a banner to promote products and offers on your storefront.</p>
                            <Link className={styles.createButton} href="/banners/new">
                                <FiPlus aria-hidden="true" /> Create your first banner
                            </Link>
                        </div>
                    ) : (
                        <div className={styles.bannerList}>
                            {banners.map((banner, index) => (
                                <article
                                    className={styles.bannerCard}
                                    key={banner._id}
                                    style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
                                >
                                    <div className={styles.bannerImage}>
                                        {banner.image?.url ? (
                                            <img src={banner.image.url} alt="" />
                                        ) : (
                                            <FiImage aria-hidden="true" />
                                        )}
                                    </div>
                                    <div className={styles.bannerInfo}>
                                        <div className={styles.bannerTitleRow}>
                                            <h3>{banner.title}</h3>
                                            <span className={banner.status === 'published' ? styles.publishedBadge : styles.draftBadge}>
                                                <span />
                                                {banner.status === 'published' ? 'Published' : 'Draft'}
                                            </span>
                                        </div>
                                        <p>{banner.description}</p>
                                        <span className={styles.bannerLink}>{banner.buttonText || 'Shop Now'} · {banner.buttonLink || '/products'}</span>
                                    </div>
                                    <Link
                                        className={styles.editButton}
                                        href={`/banners/${banner._id}`}
                                        aria-label={`Edit ${banner.title}`}
                                        title="Edit banner"
                                    >
                                        <FiEdit2 aria-hidden="true" />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
