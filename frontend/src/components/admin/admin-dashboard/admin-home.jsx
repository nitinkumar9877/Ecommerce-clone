'use client';

import Link from 'next/link';
import {
    FiArrowUpRight,
    FiImage,
    FiShield,
    FiTag,
    FiUsers,
    FiLayout
} from 'react-icons/fi';
import { useAuth } from '@/context/auth-context.jsx';
import styles from './admin-home.module.scss';

const managementCards = [
    {
        href: '/admin/sellers',
        label: 'PEOPLE & ACCESS',
        title: 'Seller management',
        description: 'Review seller accounts and manage approval status.',
        icon: FiUsers,
        tone: 'blue',
    },
    {
        href: '/admin/categories',
        label: 'CATALOG STRUCTURE',
        title: 'Category management',
        description: 'Create and organize the categories in your shop.',
        icon: FiTag,
        tone: 'violet',
    },
    {
        href: '/admin/banners',
        label: 'STORE PRESENTATION',
        title: 'Banner management',
        description: 'Update the visual campaigns on your storefront.',
        icon: FiImage,
        tone: 'mint',
    },
    {
        href: '/admin/header',
        label: 'BRAND EXPERIENCE',
        title: 'Header management',
        description: 'Manage your storefront logo, search, and navigation.',
        icon: FiLayout,
        tone: 'amber',
    },
];

const formatDate = (date) => {
    if (!date) return 'Unavailable';

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return 'Unavailable';

    return parsedDate.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

export default function AdminHome() {
    const { user } = useAuth();
    const displayName = user?.name || user?.username || 'Administrator';
    const initials = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
    const accountStatus = user?.isActive === true
        ? 'Active'
        : user?.isActive === false
            ? 'Inactive'
            : 'Unavailable';

    return (
        <main className={styles.dashboard}>
            <div className={styles.main}>
                <header className={styles.topbar}>
                    <div>
                        <p className={styles.breadcrumb}>Workspace <span>/</span> Admin</p>
                        <h1>Account overview</h1>
                    </div>
                    <span className={styles.accessPill}>
                        <FiShield aria-hidden="true" />
                        Administrator
                    </span>
                </header>

                <section className={styles.profilePanel} aria-labelledby="profile-title">
                    <div className={styles.profileIdentity}>
                        <div className={styles.avatar} aria-hidden="true">{initials}</div>
                        <div className={styles.identityCopy}>
                            <p className={styles.kicker}>ADMIN PROFILE</p>
                            <h2 id="profile-title">{displayName}</h2>
                            <p className={styles.email}>{user?.email || 'Email unavailable'}</p>
                            <span className={styles.accountState}>
                                <span className={`${styles.stateDot} ${accountStatus === 'Active' ? styles.activeDot : ''}`} />
                                {accountStatus} account
                            </span>
                        </div>
                        <span className={styles.roleBadge}>
                            <FiShield aria-hidden="true" />
                            {user?.role || 'Admin'}
                        </span>
                    </div>

                    <div className={styles.profileDivider} />

                    <div className={styles.detailsHeading}>
                        <div>
                            <p className={styles.kicker}>YOUR ACCOUNT</p>
                            <h3>Profile details</h3>
                        </div>
                        <span className={styles.detailsHint}>Signed in to ShopSphere</span>
                    </div>

                    <dl className={styles.detailsGrid}>
                        <div className={styles.detailItem}>
                            <dt>Username</dt>
                            <dd>{user?.username || 'Unavailable'}</dd>
                        </div>
                        <div className={styles.detailItem}>
                            <dt>Phone number</dt>
                            <dd>{user?.phoneNum || 'Unavailable'}</dd>
                        </div>
                        <div className={styles.detailItem}>
                            <dt>Account created</dt>
                            <dd>{formatDate(user?.createdAt)}</dd>
                        </div>
                        <div className={styles.detailItem}>
                            <dt>Account status</dt>
                            <dd className={accountStatus === 'Active' ? styles.activeText : ''}>
                                {accountStatus}
                            </dd>
                        </div>
                    </dl>
                </section>

                <section className={styles.management} aria-labelledby="management-title">
                    <div className={styles.sectionHeading}>
                        <div>
                            <p className={styles.kicker}>ADMIN CAPABILITIES</p>
                            <h2 id="management-title">What you can manage</h2>
                        </div>
                        <p>Choose an area to open its management tools.</p>
                    </div>

                    <div className={styles.cardGrid}>
                        {managementCards.map(({ href, label, title, description, icon: Icon, tone }, index) => (
                            <Link
                                className={`${styles.managementCard} ${styles[tone]}`}
                                href={href}
                                key={href}
                                data-admin-reveal
                                style={{ '--reveal-delay': `${index * 70}ms` }}
                            >
                                <div className={styles.cardTop}>
                                    <span className={styles.cardIcon}><Icon aria-hidden="true" /></span>
                                    <span className={styles.cardArrow}><FiArrowUpRight aria-hidden="true" /></span>
                                </div>
                                <p className={styles.cardLabel}>{label}</p>
                                <h3>{title}</h3>
                                <p className={styles.cardDescription}>{description}</p>
                            </Link>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
}
