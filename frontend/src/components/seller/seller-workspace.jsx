'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
    FiBox,
    FiGrid,
    FiLogOut,
    FiPlus,
    FiShoppingBag,
    FiUser,
} from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from '@/components/styles/seller/seller-workspace.module.scss';

const navigation = [
    { href: '/seller', label: 'Dashboard', icon: FiGrid },
    { href: '/seller/products', label: 'Products', icon: FiBox },
    { href: '/seller/products/new', label: 'Add product', icon: FiPlus },
];

function NavigationLinks({ pathname }) {
    return navigation.map(({ href, label, icon: Icon }) => {
        const active = pathname && (href === '/seller'
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`));
        return (
            <Link
                aria-current={active ? 'page' : undefined}
                className={`${styles.navLink} ${active ? styles.activeLink : ''}`}
                href={href}
                key={href}
            >
                <Icon aria-hidden="true" />
                <span>{label}</span>
            </Link>
        );
    });
}

function SellerNavigation() {
    const pathname = usePathname();
    return <NavigationLinks pathname={pathname} />;
}

export default function SellerWorkspace({ children }) {
    const { user, logout, isAuthenticated, authStatus } = useAuth();
    const router = useRouter();
    const mainRef = useRef(null);
    const [logoutError, setLogoutError] = useState('');
    const displayName = user?.name || user?.username || 'Seller';
    const initials = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    useEffect(() => {
        const root = mainRef.current;
        if (!root || !('IntersectionObserver' in window) || !('MutationObserver' in window)) {
            return undefined;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.setAttribute('data-seller-revealed', 'true');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -28px 0px' });

        const observeNode = (node) => {
            if (node.nodeType !== 1) return;
            if (node.matches('[data-seller-reveal]')) observer.observe(node);
            node.querySelectorAll('[data-seller-reveal]').forEach((element) => observer.observe(element));
        };

        const unobserveNode = (node) => {
            if (node.nodeType !== 1) return;
            if (node.matches('[data-seller-reveal]')) observer.unobserve(node);
            node.querySelectorAll('[data-seller-reveal]').forEach((element) => observer.unobserve(element));
        };

        root.setAttribute('data-seller-reveal-ready', 'true');
        observeNode(root);

        const mutations = new MutationObserver((records) => {
            records.forEach((record) => {
                record.addedNodes.forEach(observeNode);
                record.removedNodes.forEach(unobserveNode);
            });
        });
        mutations.observe(root, { childList: true, subtree: true });

        return () => {
            mutations.disconnect();
            observer.disconnect();
            root.removeAttribute('data-seller-reveal-ready');
        };
    }, []);

    const handleLogout = async () => {
        setLogoutError('');
        try {
            await logout();
            router.replace('/login');
        } catch (error) {
            setLogoutError(error?.message || 'Unable to sign out right now.');
        }
    };

    return (
        <div className={styles.workspace}>
            <header className={styles.topbar}>
                <Link className={styles.brand} href="/seller" aria-label="Seller dashboard home">
                    <span className={styles.brandMark}><FiShoppingBag aria-hidden="true" /></span>
                    <span className={styles.brandName}>ShopSphere<span>SELLER STUDIO</span></span>
                </Link>

                <nav className={styles.navigation} aria-label="Seller navigation">
                    <Suspense fallback={<NavigationLinks pathname={null} />}>
                        <SellerNavigation />
                    </Suspense>
                </nav>

                <div className={styles.accountActions}>
                    {isAuthenticated && user?._id && user.isApproved === true && user.isActive === true && (
                        <Link className={styles.storeLink} href={`/seller/${user._id}`} title="View public store">
                            <FiUser aria-hidden="true" />
                            <span>My store</span>
                        </Link>
                    )}
                    {isAuthenticated ? (
                        <>
                            <span className={styles.accountChip}>
                                <span className={styles.avatar}>{initials}</span>
                                <span className={styles.accountName}>{displayName}</span>
                            </span>
                            <button className={styles.logoutButton} type="button" onClick={handleLogout} aria-label="Sign out">
                                <FiLogOut aria-hidden="true" />
                            </button>
                        </>
                    ) : authStatus !== 'loading' ? (
                        <Link className={styles.storeLink} href="/login">Sign in</Link>
                    ) : null}
                </div>
            </header>

            {logoutError && <p className={styles.logoutError} role="alert">{logoutError}</p>}
            <div className={styles.main} ref={mainRef}>{children}</div>
        </div>
    );
}
