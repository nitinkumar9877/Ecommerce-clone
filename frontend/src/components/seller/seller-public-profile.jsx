'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FiAlertCircle, FiArrowLeft, FiCheckCircle, FiUser } from 'react-icons/fi';
import { sellerAPIs } from '@/services/seller.services';
import styles from './seller-public-profile.module.scss';

function getError(error) {
    const data = error.response?.data;
    return data?.message || data?.error || error.message || 'Unable to load this seller.';
}

export default function SellerPublicProfile({ sellerId }) {
    const [profile, setProfile] = useState({ sellerId: null, seller: null, error: '' });

    useEffect(() => {
        let active = true;

        sellerAPIs.getApprovedById(sellerId)
            .then((result) => {
                if (!result.seller) throw new Error('Seller profile was not included in the response.');
                if (active) setProfile({ sellerId, seller: result.seller, error: '' });
            })
            .catch((requestError) => {
                if (active) setProfile({ sellerId, seller: null, error: getError(requestError) });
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
                    <FiArrowLeft aria-hidden="true" />
                    Back to shop
                </Link>

                {loading ? (
                    <section className={styles.card} aria-live="polite">
                        <div className={styles.avatar}><FiUser aria-hidden="true" /></div>
                        <p className={styles.subtitle}>Loading seller profile...</p>
                    </section>
                ) : error ? (
                    <section className={styles.card} role="alert">
                        <FiAlertCircle className={styles.errorIcon} aria-hidden="true" />
                        <h1>Seller profile unavailable</h1>
                        <p className={styles.subtitle}>{error}</p>
                        <Link className={styles.shopLink} href="/">Continue shopping</Link>
                    </section>
                ) : (
                    <section className={styles.card}>
                        <div className={styles.avatar}><FiUser aria-hidden="true" /></div>
                        <p className={styles.eyebrow}>ShopSphere seller</p>
                        <h1>{seller.name}</h1>
                        <p className={styles.username}>@{seller.username}</p>
                        <div className={styles.status}>
                            <FiCheckCircle aria-hidden="true" />
                            Approved and active seller
                        </div>
                        <p className={styles.subtitle}>This seller profile is active on the ShopSphere marketplace.</p>
                        <Link className={styles.shopLink} href="/">Browse the shop</Link>
                    </section>
                )}
            </div>
        </main>
    );
}
