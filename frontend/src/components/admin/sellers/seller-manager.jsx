'use client';

import { useEffect, useState } from 'react';
import {
    FiAlertCircle,
    FiCheck,
    FiCheckCircle,
    FiClock,
    FiRefreshCw,
    FiUser,
    FiUsers,
} from 'react-icons/fi';
import { adminAPIs } from '@/services/admin.services';
import styles from './seller-manager.module.scss';

function getError(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to complete the seller request.';
}

function getInitials(seller) {
    return (seller.name || seller.username || 'Seller')
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

function formatDate(value) {
    if (!value) return 'Unavailable';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Unavailable';

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export default function SellerManager() {
    const [sellers, setSellers] = useState([]);
    const [details, setDetails] = useState({});
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState('');
    const [detailsBusyId, setDetailsBusyId] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        let active = true;

        adminAPIs.getAllSellers()
            .then((result) => {
                if (!Array.isArray(result?.sellers)) {
                    throw new Error('The seller list response was invalid.');
                }
                if (active) setSellers(result.sellers);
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

    const showDetails = async (id) => {
        setDetailsBusyId(id);
        setError('');
        try {
            const result = await adminAPIs.getSellerById(id);
            if (!result?.seller) {
                throw new Error('Seller details were not returned.');
            }
            setDetails((current) => ({ ...current, [id]: result.seller }));
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setDetailsBusyId('');
        }
    };

    const toggleApproval = async (seller) => {
        setBusyId(seller._id);
        setError('');
        setSuccess('');
        try {
            const result = await adminAPIs.updateSellerApproval(seller._id);
            const updatedSeller = result?.seller;
            if (typeof updatedSeller?.isApproved !== 'boolean') {
                throw new Error('The approval update response was invalid.');
            }

            setSellers((current) => current.map((item) => (
                item._id === seller._id
                    ? { ...item, isApproved: updatedSeller.isApproved }
                    : item
            )));
            setDetails((current) => current[seller._id]
                ? {
                    ...current,
                    [seller._id]: {
                        ...current[seller._id],
                        isApproved: updatedSeller.isApproved,
                    },
                }
                : current);
            setSuccess(`${seller.name} is ${updatedSeller.isApproved ? 'approved' : 'no longer approved'}.`);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusyId('');
        }
    };

    const approvedCount = sellers.filter((seller) => seller.isApproved).length;
    const pendingCount = sellers.length - approvedCount;

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.header}>
                    <div>
                        <p className={styles.eyebrow}>Marketplace management</p>
                        <h1>Seller accounts</h1>
                        <p className={styles.subtitle}>Review seller profiles and manage marketplace access.</p>
                    </div>
                    {!loading && (
                        <span className={styles.totalBadge}>
                            <FiUsers aria-hidden="true" />
                            {sellers.length} {sellers.length === 1 ? 'seller' : 'sellers'}
                        </span>
                    )}
                </header>

                <section className={styles.statsGrid} aria-label="Seller account summary">
                    <article className={styles.statCard} style={{ '--stat-index': 0 }}>
                        <span className={`${styles.statIcon} ${styles.totalIcon}`}><FiUsers aria-hidden="true" /></span>
                        <div>
                            <p>Total sellers</p>
                            <strong>{loading ? '—' : sellers.length}</strong>
                        </div>
                    </article>
                    <article className={styles.statCard} style={{ '--stat-index': 1 }}>
                        <span className={`${styles.statIcon} ${styles.approvedIcon}`}><FiCheckCircle aria-hidden="true" /></span>
                        <div>
                            <p>Approved</p>
                            <strong>{loading ? '—' : approvedCount}</strong>
                        </div>
                    </article>
                    <article className={styles.statCard} style={{ '--stat-index': 2 }}>
                        <span className={`${styles.statIcon} ${styles.pendingIcon}`}><FiClock aria-hidden="true" /></span>
                        <div>
                            <p>Awaiting approval</p>
                            <strong>{loading ? '—' : pendingCount}</strong>
                        </div>
                    </article>
                </section>

                {error && (
                    <div className={styles.alert} role="alert">
                        <FiAlertCircle aria-hidden="true" />
                        <span>{error}</span>
                    </div>
                )}
                {success && (
                    <div className={styles.success} role="status">
                        <FiCheck aria-hidden="true" />
                        <span>{success}</span>
                    </div>
                )}

                <section className={styles.sellerSection} aria-labelledby="seller-list-title">
                    <div className={styles.listHeading}>
                        <div>
                            <p className={styles.eyebrow}>People & access</p>
                            <h2 id="seller-list-title">All sellers</h2>
                        </div>
                        {!loading && <span>{sellers.length} accounts</span>}
                    </div>

                    {loading ? (
                        <div className={styles.skeletonList} role="status" aria-label="Loading seller accounts">
                            {[0, 1, 2].map((item) => (
                                <div className={styles.skeletonRow} key={item} />
                            ))}
                        </div>
                    ) : sellers.length === 0 ? (
                        <div className={styles.emptyState}>
                            <span className={styles.emptyIcon}><FiUsers aria-hidden="true" /></span>
                            <h3>No seller accounts yet</h3>
                            <p>New seller accounts will appear here when they register.</p>
                        </div>
                    ) : (
                        <div className={styles.sellerList}>
                            {sellers.map((seller, index) => {
                                const isApproved = seller.isApproved === true;
                                const detailsLoading = detailsBusyId === seller._id;

                                return (
                                    <article
                                        className={styles.sellerCard}
                                        data-seller-id={seller._id}
                                        data-admin-reveal
                                        key={seller._id}
                                        style={{ '--reveal-delay': `${(index % 8) * 45}ms` }}
                                    >
                                        <div className={styles.sellerMain}>
                                            <div className={styles.sellerIdentity}>
                                                <span className={styles.avatar} aria-hidden="true">{getInitials(seller)}</span>
                                                <div className={styles.sellerInfo}>
                                                    <h3>{seller.name || seller.username || 'Seller'}</h3>
                                                    <p>{seller.email || 'Email unavailable'}</p>
                                                    <span className={styles.username}>@{seller.username || 'seller'}</span>
                                                </div>
                                            </div>

                                            <div className={styles.sellerActions}>
                                                <span className={isApproved ? styles.approvedBadge : styles.pendingBadge}>
                                                    <span className={styles.badgeDot} />
                                                    {isApproved ? 'Approved' : 'Pending'}
                                                </span>
                                                <button
                                                    className={styles.secondaryButton}
                                                    type="button"
                                                    disabled={detailsLoading}
                                                    onClick={() => showDetails(seller._id)}
                                                >
                                                    {detailsLoading
                                                        ? <><FiRefreshCw className={styles.spinner} aria-hidden="true" /> Loading</>
                                                        : details[seller._id] ? 'Refresh details' : 'View details'}
                                                </button>
                                                <button
                                                    className={isApproved ? styles.revokeButton : styles.approveButton}
                                                    type="button"
                                                    disabled={busyId === seller._id}
                                                    onClick={() => toggleApproval(seller)}
                                                >
                                                    {busyId === seller._id
                                                        ? <FiRefreshCw className={styles.spinner} aria-label="Updating approval" />
                                                        : isApproved ? 'Revoke approval' : 'Approve seller'}
                                                </button>
                                            </div>
                                        </div>

                                        {details[seller._id] && (
                                            <div className={styles.details}>
                                                <div>
                                                    <span>Phone number</span>
                                                    <strong>{details[seller._id].phoneNum || 'Not provided'}</strong>
                                                </div>
                                                <div>
                                                    <span>Joined</span>
                                                    <strong>{formatDate(details[seller._id].createdAt)}</strong>
                                                </div>
                                            </div>
                                        )}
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
