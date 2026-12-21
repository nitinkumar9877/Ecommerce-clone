'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiLogOut } from 'react-icons/fi';
import { useAuth } from '@/context/auth-context';
import styles from './hold-to-logout.module.scss';

const HOLD_DURATION = 900;

export default function HoldToLogout({ variant = 'header' }) {
    const router = useRouter();
    const { authStatus, isAuthenticated, logout } = useAuth();
    const [holding, setHolding] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const [error, setError] = useState('');
    const timer = useRef(null);

    useEffect(() => () => {
        if (timer.current) window.clearTimeout(timer.current);
    }, []);

    const completeLogout = async () => {
        setError('');
        setSigningOut(true);
        try {
            await logout();
        } catch {
            setError('Signed out locally; the server could not confirm logout.');
        } finally {
            router.replace('/');
        }
    };

    const beginHold = (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        if (timer.current || signingOut || authStatus !== 'authenticated') return;
        setHolding(true);
        timer.current = window.setTimeout(() => {
            timer.current = null;
            setHolding(false);
            completeLogout();
        }, HOLD_DURATION);
    };

    const cancelHold = () => {
        if (timer.current) {
            window.clearTimeout(timer.current);
            timer.current = null;
        }
        setHolding(false);
    };

    if (!isAuthenticated) return null;

    return (
        <div className={`${styles.wrapper} ${styles[variant] || ''}`}>
            <button
                type="button"
                className={`${styles.button} ${holding ? styles.holding : ''}`}
                onPointerDown={beginHold}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onKeyDown={(event) => {
                    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
                        event.preventDefault();
                        beginHold(event);
                    }
                    if (event.key === 'Escape') cancelHold();
                }}
                onKeyUp={(event) => {
                    if (event.key === ' ' || event.key === 'Enter') cancelHold();
                }}
                onBlur={cancelHold}
                disabled={signingOut}
                aria-label="Press and hold for one second to log out"
                aria-busy={signingOut}
            >
                <span className={styles.progress} aria-hidden="true" />
                <FiLogOut aria-hidden="true" />
                <span className={styles.label}>
                    {signingOut ? 'Logging out…' : holding ? 'Keep holding…' : 'Hold to log out'}
                </span>
            </button>
            {error && <span className={styles.error} role="status">{error}</span>}
        </div>
    );
}
