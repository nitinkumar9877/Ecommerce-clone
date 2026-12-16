'use client'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiMenu, FiSearch, FiShoppingBag } from 'react-icons/fi';
import { headerAPIs } from '@/services/header.services';
import { useAuth } from '@/context/auth-context';
import styles from '../styles/header.module.scss';

const authRouteByKey = {
    login: '/login',
    registerCustomer: '/user-register',
    registerSeller: '/seller-register',
};

export default function HeaderDisplay() {
    const [header, setHeader] = useState(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [logoutError, setLogoutError] = useState('');
    const { authStatus, isAuthenticated, logout } = useAuth();

    useEffect(() => {
        let active = true;

        headerAPIs.get()
            .then((result) => {
                if (active) {
                    setHeader(result.data);
                }
            })
            .catch(() => {
                if (active) {
                    setHeader(null);
                }
            });
        return () => {
            active = false;
        };
    }, []);

    if (!header) {
        return null;
    }

    const handleLogout = async () => {
        setLogoutError('');
        try {
            await logout();
        } catch {
            setLogoutError('Your local session ended, but the server could not confirm logout.');
        }
    };

    const visibleLinks = (header.navLinks || []).filter((link) => link.isVisible);
    const authLinks = header.authLinks || [];
    return (
        <header className={styles.displayHeader}>
            <Link href="/" className={styles.brand} aria-label="ShopSphere home">
                {header.logo?.url ? (
                    <img src={header.logo.url} alt="" className={styles.logo} />
                ) : (
                    <FiShoppingBag aria-hidden="true" />
                )}
                <span>ShopSphere</span>
            </Link>

            <button
                type="button"
                className={styles.menuButton}
                onClick={() => setMenuOpen((open) => !open)}
                aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
                aria-expanded={menuOpen}
            >
                <FiMenu aria-hidden="true" />
            </button>

            <nav className={`${styles.navigation} ${menuOpen ? styles.navigationOpen : ''}`} aria-label="Main navigation">
                {visibleLinks
                    .sort((a, b) => (a.order || 0) - (b.order || 0))
                    .map((link) => (
                        <Link key={`${link.label}-${link.path}`} href={link.path}>
                            {link.label}
                        </Link>
                    ))}
            </nav>

            <div className={styles.actions}>
                <label className={styles.search}>
                    <FiSearch aria-hidden="true" />
                    <span className={styles.visuallyHidden}>Search</span>
                    <input type="search" placeholder={header.searchPlaceholder || 'Search products...'} />
                </label>
                {authStatus === 'loading' ? null : isAuthenticated ? (
                    <button
                        type="button"
                        className={`${styles.secondaryAction} ${styles.logoutButton}`}
                        onClick={handleLogout}
                    >
                        Sign out
                    </button>
                ) : authLinks.map((link) => (
                    <Link
                        key={link.key}
                        href={authRouteByKey[link.key] || link.path}
                        className={link.key === 'registerCustomer' ? styles.primaryAction : styles.secondaryAction}
                    >
                        {link.label}
                    </Link>
                ))}
                {logoutError && <p className={styles.logoutError} role="alert">{logoutError}</p>}
            </div>
        </header>
    );
}
