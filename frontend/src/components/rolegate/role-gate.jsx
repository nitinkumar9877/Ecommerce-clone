"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiAlertCircle } from "react-icons/fi";
import { useAuth } from "@/context/auth-context";
import styles from "@/components/rolegate/role-gate.module.scss";
export default function RoleGate({ role, children }) {
    const pathname = usePathname();
    const { user, authStatus, isAuthenticated } = useAuth();
    const pageClass = role === "seller" ? styles.sellerPage : styles.page;
    const loginHref = `/login?next=${encodeURIComponent(pathname || (role === "admin" ? "/admin" : "/me-seller"))}`;

    // Wait until session restoration finishes.
    if (authStatus === "loading") {
        return (
            <main className={pageClass}>
                <p className={styles.loading}>
                    Checking access...
                </p>
            </main>
        );
    }

    // User is not authenticated.
    if (!isAuthenticated) {
        return (
            <main className={pageClass}>
                <section className={styles.notice} data-admin-reveal>
                    <FiAlertCircle />
                    <div>
                        <h1>Access required</h1>
                        <p>Please sign in to continue.</p>
                        <Link className={styles.button} href={loginHref}>
                            Go to sign in
                        </Link>
                    </div>
                </section>
            </main>
        );
    }

    // Check user role.
    if (user?.role !== role) {
        return (
            <main className={pageClass}>
                <section className={styles.notice} data-admin-reveal>
                    <FiAlertCircle />
                    <div>
                        <h1>Access denied</h1>
                        <p>This page is available to {role}s only. </p>
                        <Link className={styles.button} href="/" >
                            Go to home
                        </Link>
                    </div>
                </section>
            </main>
        );
    }
    return children;
}
