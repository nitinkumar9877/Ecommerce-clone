'use client';

import { useEffect, useState } from 'react';
import { FiAlertCircle, FiCheck, FiRefreshCw, FiUser } from 'react-icons/fi';
import { sellerAPIs } from '@/services/seller.services';
import styles from './management.module.scss';

function getError(error) {
    const data = error.response?.data;
    return data?.message || data?.error || error.message || 'Unable to load sellers.';
}

export default function SellerManager() {
    const [sellers, setSellers] = useState([]);
    const [details, setDetails] = useState({});
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        let active = true;
        sellerAPIs.getAll()
            .then((result) => {
                if (active) setSellers(result.sellers || []);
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
        setError('');
        try {
            const result = await sellerAPIs.getAnyById(id);
            setDetails((current) => ({ ...current, [id]: result.seller }));
        } catch (requestError) {
            setError(getError(requestError));
        }
    };

    const toggleApproval = async (seller) => {
        setBusyId(seller._id);
        setError('');
        setSuccess('');
        try {
            const result = await sellerAPIs.toggleApproval(seller._id);
            const updatedSeller = result.seller;
            setSellers((current) => current.map((item) =>
                item._id === seller._id ? { ...item, isApproved: updatedSeller.isApproved } : item
            ));
            setDetails((current) => current[seller._id]
                ? { ...current, [seller._id]: { ...current[seller._id], isApproved: updatedSeller.isApproved } }
                : current);
            setSuccess(`${seller.name} is ${updatedSeller.isApproved ? 'approved' : 'no longer approved'}.`);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusyId('');
        }
    };

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.header}>
                    <div>
                        <p className={styles.eyebrow}>Admin dashboard</p>
                        <h1>Seller accounts</h1>
                        <p className={styles.subtitle}>Review seller profiles and update approval status.</p>
                    </div>
                    {!loading && <span className={styles.badge}>{sellers.length} sellers</span>}
                </header>

                {error && <div className={styles.alert} role="alert"><FiAlertCircle aria-hidden="true" /> {error}</div>}
                {success && <div className={styles.success} role="status"><FiCheck aria-hidden="true" /> {success}</div>}
                {loading ? (
                    <p className={styles.loading}>Loading sellers...</p>
                ) : sellers.length === 0 ? (
                    <section className={styles.panel}>No seller accounts found.</section>
                ) : (
                    <section className={styles.panel} aria-label="Seller list">
                        <div className={styles.list}>
                            {sellers.map((seller, index) => (
                                <article className={styles.row} key={seller._id} style={{ animationDelay: `${index * 45}ms` }}>
                                    <div>
                                        <h3><FiUser aria-hidden="true" /> {seller.name}</h3>
                                        <p>{seller.email} · @{seller.username}</p>
                                        {details[seller._id] && (
                                            <div className={styles.details}>
                                                Phone: {details[seller._id].phoneNum || 'Not provided'}<br />
                                                Joined: {details[seller._id].createdAt
                                                    ? new Date(details[seller._id].createdAt).toLocaleDateString()
                                                    : 'Unknown'}
                                            </div>
                                        )}
                                    </div>
                                    <div className={styles.rowActions}>
                                        <span className={seller.isApproved ? styles.badge : styles.pendingBadge}>
                                            {seller.isApproved ? 'Approved' : 'Pending'}
                                        </span>
                                        <button className={styles.secondaryButton} type="button" onClick={() => showDetails(seller._id)}>
                                            {details[seller._id] ? 'Refresh details' : 'View details'}
                                        </button>
                                        <button
                                            className={seller.isApproved ? styles.dangerButton : styles.button}
                                            type="button"
                                            disabled={busyId === seller._id}
                                            onClick={() => toggleApproval(seller)}
                                        >
                                            {busyId === seller._id
                                                ? <FiRefreshCw aria-hidden="true" />
                                                : seller.isApproved ? 'Revoke approval' : 'Approve seller'}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}
