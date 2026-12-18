"use client";
import Link from "next/link";
import { FiAlertCircle } from "react-icons/fi";
import { useAuth } from "@/context/auth-context";
import styles from "../admin/management.module.scss";
export default function RoleGate({ role, children }) {

    const { user, authStatus, isAuthenticated } = useAuth();

    // Wait until session restoration finishes.
    if (authStatus === "loading") {
        return (
            <main className={styles.page}>
                <p className={styles.loading}>
                    Checking access...
                </p>
            </main>
        );
    }

    // User is not authenticated.
    if (!isAuthenticated) {
        return (
            <main className={styles.page}>
                <section className={styles.notice}>
                    <FiAlertCircle />
                    <div>
                        <h1>Access required</h1>
                        <p>Please sign in to continue.</p>
                        <Link className={styles.button} href="/login" >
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
            <main className={styles.page}>
                <section className={styles.notice}>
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
