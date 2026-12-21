'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FiArrowRight, FiHeart, FiMail, FiShield, FiUser } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from './profile.module.scss';

function getInitials(name) {
    return (name || 'ShopSphere customer')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');
}

export default function CustomerProfilePage() {
    const router = useRouter();
    const { user, authStatus, wishlistProductIds } = useAuth();

    useEffect(() => {
        if (authStatus === 'unauthenticated') {
            router.replace('/login?next=%2Fprofile');
        } else if (authStatus === 'authenticated' && user?.role !== 'customer') {
            router.replace('/');
        }
    }, [authStatus, user?.role, router]);

    if (authStatus !== 'authenticated' || user?.role !== 'customer') {
        return (
            <main className={styles.page} aria-busy={authStatus === 'loading'}>
                <div className={styles.loadingCard}>Loading your profile…</div>
            </main>
        );
    }

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <header className={styles.pageHeader}>
                    <p className={styles.eyebrow}>Your account</p>
                    <h1>Profile &amp; preferences</h1>
                    <p>Your ShopSphere details, all in one place.</p>
                </header>

                <section className={styles.profileCard} aria-labelledby="profile-name">
                    <div className={styles.profileTop}>
                        <div className={styles.avatar} aria-hidden="true">{getInitials(user.name || user.username)}</div>
                        <div className={styles.identity}>
                            <span className={styles.memberTag}><FiShield aria-hidden="true" /> Customer account</span>
                            <h2 id="profile-name">{user.name || user.username}</h2>
                            <p>Member since {user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'your first visit'}</p>
                        </div>
                    </div>

                    <div className={styles.details}>
                        <div className={styles.detailItem}>
                            <span className={styles.detailIcon}><FiUser aria-hidden="true" /></span>
                            <div><small>Username</small><strong>{user.username || 'Not provided'}</strong></div>
                        </div>
                        <div className={styles.detailItem}>
                            <span className={styles.detailIcon}><FiMail aria-hidden="true" /></span>
                            <div><small>Email address</small><strong>{user.email || 'Not provided'}</strong></div>
                        </div>
                    </div>

                    <div className={styles.profileActions}>
                        <Link href="/wishlist" className={styles.wishlistLink}>
                            <FiHeart aria-hidden="true" />
                            My wishlist
                            <span>{wishlistProductIds.length}</span>
                            <FiArrowRight className={styles.arrow} aria-hidden="true" />
                        </Link>
                        <Link href="/" className={styles.shopLink}>Continue shopping <FiArrowRight aria-hidden="true" /></Link>
                    </div>
                </section>

                <p className={styles.note}>Need to update your account details? Contact ShopSphere support for help.</p>
            </div>
        </main>
    );
}
