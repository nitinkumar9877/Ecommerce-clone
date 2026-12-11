'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FiAlertCircle } from 'react-icons/fi';
import { authAPIs } from '@/services/auth.services';
import styles from './management.module.scss';

export default function RoleGate({ role, children }) {
    const [access, setAccess] = useState('checking');

    useEffect(() => {
        let active = true;
        authAPIs.refreshToken()
            .then((result) => {
                if (active) setAccess(result.role === role ? 'allowed' : 'denied');
            })
            .catch(() => {
                if (active) setAccess('unauthenticated');
            });

        return () => {
            active = false;
        };
    }, [role]);

    if (access === 'checking') {
        return <main className={styles.page}><p className={styles.loading}>Checking access...</p></main>;
    }

    if (access !== 'allowed') {
        const message = access === 'denied'
            ? `This page is available to ${role}s only.`
            : 'Please sign in with an authorized account to continue.';

        return (
            <main className={styles.page}>
                <section className={styles.notice}>
                    <FiAlertCircle aria-hidden="true" />
                    <div>
                        <h1>Access required</h1>
                        <p>{message}</p>
                        <Link className={styles.button} href="/login">Go to sign in</Link>
                    </div>
                </section>
            </main>
        );
    }

    return children;
}
