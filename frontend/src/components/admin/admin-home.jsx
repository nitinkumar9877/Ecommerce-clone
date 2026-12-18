'use client';

import Link from 'next/link';
import { FiImage, FiTag, FiUsers } from 'react-icons/fi';
import styles from '../admin/management.module.scss';

const sections = [
    { href: '/admin/sellers', title: 'Sellers', description: 'Review seller accounts and manage approval status.', icon: FiUsers },
    { href: '/admin/categories', title: 'Categories', description: 'Create and manage the categories shown in the shop.', icon: FiTag },
    { href: '/banners', title: 'Banners', description: 'Manage published and draft storefront banners.', icon: FiImage },
];

export default function AdminHome() {
    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.header}>
                    <div>
                        <p className={styles.eyebrow}>ShopSphere</p>
                        <h1>Admin dashboard</h1>
                        <p className={styles.subtitle}>Manage sellers, categories, and storefront content.</p>
                    </div>
                </header>
                <section className={styles.cards} aria-label="Admin tools">
                    {sections.map(({ href, title, description, icon: Icon }) => (
                        <Link className={styles.dashboardCard} href={href} key={href}>
                            <span>
                                <span className={styles.cardIcon}><Icon aria-hidden="true" /></span>
                                <strong>{title}</strong>
                                <p>{description}</p>
                            </span>
                            <span className={styles.eyebrow}>Open section →</span>
                        </Link>
                    ))}
                </section>
            </div>
        </main>
    );
}
