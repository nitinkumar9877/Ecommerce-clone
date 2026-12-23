'use client'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiHeart, FiMenu, FiPackage, FiSearch, FiShoppingBag, FiUser } from 'react-icons/fi';
import { headerAPIs } from '@/services/header.services';
import { useAuth } from '@/context/auth-context';
import HoldToLogout from '@/components/shared/hold-to-logout';
import styles from '../styles/header.module.scss';

const authRouteByKey = {
    login: '/login',
    registerCustomer: '/user-register',
    registerSeller: '/seller-register',
};

export default function HeaderDisplay() {
    const [header, setHeader] = useState(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [cartBump, setCartBump] = useState(0);
    const { authStatus, isAuthenticated, user, wishlistProductIds, cartCount } = useAuth();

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

    useEffect(() => {
        const animateCart = () => setCartBump((current) => current + 1);
        window.addEventListener('cart:flight-complete', animateCart);
        return () => window.removeEventListener('cart:flight-complete', animateCart);
    }, []);

    const visibleLinks = (header?.navLinks || []).filter((link) => link.isVisible);
    const authLinks = header?.authLinks?.length
        ? header.authLinks
        : [
            { key: 'login', label: 'Sign in' },
            { key: 'registerCustomer', label: 'Create account' },
        ];
    return (
        <header className={styles.displayHeader}>
            <Link href="/" className={styles.brand} aria-label="ShopSphere home">
                {header?.logo?.url ? (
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
                    <input type="search" placeholder={header?.searchPlaceholder || 'Search products...'} />
                </label>
                {authStatus === 'loading' ? null : isAuthenticated ? (
                    <>
                        {user?.role === 'customer' && (
                            <>
                                <Link
                                    href="/wishlist"
                                    className={styles.iconAction}
                                    aria-label={`Wishlist, ${wishlistProductIds.length} saved products`}
                                    title="Wishlist"
                                >
                                    <FiHeart aria-hidden="true" />
                                    {wishlistProductIds.length > 0 && (
                                        <span className={styles.wishlistCount}>{wishlistProductIds.length}</span>
                                    )}
                                </Link>
                                <Link
                                    href="/cart"
                                    className={styles.iconAction}
                                    aria-label={`Shopping bag, ${cartCount} items`}
                                    title="Shopping bag"
                                    data-cart-target="true"
                                >
                                    <FiShoppingBag key={cartBump} className={cartBump ? styles.cartBump : undefined} aria-hidden="true" />
                                    {cartCount > 0 && <span className={styles.cartCount}>{cartCount}</span>}
                                </Link>
                                <Link
                                    href="/customer/orders"
                                    className={`${styles.iconAction} ${styles.ordersAction}`}
                                    aria-label="My orders"
                                    title="My orders"
                                >
                                    <FiPackage aria-hidden="true" />
                                </Link>
                                <Link href="/profile" className={styles.profileAction}>
                                    <FiUser aria-hidden="true" />
                                    <span>Profile</span>
                                </Link>
                            </>
                        )}
                        <HoldToLogout variant="header" />
                    </>
                ) : authLinks.map((link) => (
                    <Link
                        key={link.key}
                        href={authRouteByKey[link.key] || link.path}
                        className={link.key === 'registerCustomer' ? styles.primaryAction : styles.secondaryAction}
                    >
                        {link.label}
                    </Link>
                ))}
            </div>
        </header>
    );
}
