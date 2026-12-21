'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { FiGrid, FiImage, FiLayout, FiShield, FiTag, FiUsers } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context.jsx';
import HoldToLogout from '@/components/shared/hold-to-logout';
import styles from './admin-workspace.module.scss';

const navigation = [
    { href: '/admin', label: 'Overview', icon: FiGrid },
    { href: '/admin/sellers', label: 'Sellers', icon: FiUsers },
    { href: '/admin/categories', label: 'Categories', icon: FiTag },
    { href: '/admin/banners', label: 'Banners', icon: FiImage },
    { href: '/admin/header', label: 'Header settings', icon: FiLayout },
];

export default function AdminWorkspace({ children }) {
    const { user, authStatus, isAuthenticated } = useAuth();
    const contentRef = useRef(null);
    const displayName = user?.name || user?.username || 'Administrator';
    const initials = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    useEffect(() => {
        const content = contentRef.current;
        if (!content || !('IntersectionObserver' in window) || !('MutationObserver' in window)) return undefined;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.setAttribute('data-admin-revealed', 'true');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

        const observeNode = (node) => {
            if (node.nodeType !== 1) return;
            if (node.matches('[data-admin-reveal]')) observer.observe(node);
            node.querySelectorAll('[data-admin-reveal]').forEach((element) => observer.observe(element));
        };

        const unobserveNode = (node) => {
            if (node.nodeType !== 1) return;
            if (node.matches('[data-admin-reveal]')) observer.unobserve(node);
            node.querySelectorAll('[data-admin-reveal]').forEach((element) => observer.unobserve(element));
        };

        content.setAttribute('data-reveal-ready', 'true');
        observeNode(content);

        const mutations = new MutationObserver((records) => {
            records.forEach((record) => {
                record.addedNodes.forEach(observeNode);
                record.removedNodes.forEach(unobserveNode);
            });
        });
        mutations.observe(content, { childList: true, subtree: true });

        return () => {
            mutations.disconnect();
            observer.disconnect();
            content.removeAttribute('data-reveal-ready');
        };
    }, []);

    return (
        <div className={styles.workspace}>
            <aside className={styles.sidebar} aria-label="Admin navigation">
                <Link className={styles.brand} href="/admin">
                    <span className={styles.brandIcon}><FiShield aria-hidden="true" /></span>
                    <span className={styles.brandText}>
                        <strong>ShopSphere</strong>
                        <small>ADMIN PANEL</small>
                    </span>
                </Link>

                <p className={styles.navHeading}>WORKSPACE</p>
                <nav className={styles.navigation}>
                    {navigation.map(({ href, label, icon: Icon }) => (
                        <Link className={styles.navLink} href={href} key={href} title={label}>
                            <Icon aria-hidden="true" />
                            <span>{label}</span>
                        </Link>
                    ))}
                </nav>

                <div className={styles.sidebarBottom}>
                    <div className={styles.sidebarAccount}>
                        <span className={styles.sidebarAvatar}>{initials}</span>
                        <span className={styles.sidebarIdentity}>
                            <strong>{displayName}</strong>
                            <small>
                                {authStatus === 'loading'
                                    ? 'Checking session'
                                    : isAuthenticated
                                        ? 'Administrator'
                                        : 'Signed out'}
                            </small>
                        </span>
                        <span
                            className={`${styles.onlineDot} ${isAuthenticated ? '' : styles.offlineDot}`}
                            aria-label={isAuthenticated ? 'Signed in' : 'Not signed in'}
                        />
                    </div>
                    <HoldToLogout variant="sidebar" />
                </div>
            </aside>

            <div className={styles.content} ref={contentRef}>{children}</div>
        </div>
    );
}
