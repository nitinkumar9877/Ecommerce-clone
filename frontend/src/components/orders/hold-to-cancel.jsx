'use client';

import { useRef, useState } from 'react';
import { FiXCircle } from 'react-icons/fi';
import styles from './orders.module.scss';

const HOLD_DURATION = 1400;

export default function HoldToCancel({ onCancel, disabled = false }) {
    const timer = useRef(null);
    const [holding, setHolding] = useState(false);

    const startHold = () => {
        if (disabled || timer.current) return;
        setHolding(true);
        timer.current = setTimeout(() => {
            timer.current = null;
            setHolding(false);
            onCancel();
        }, HOLD_DURATION);
    };

    const stopHold = () => {
        if (timer.current) {
            clearTimeout(timer.current);
            timer.current = null;
        }
        setHolding(false);
    };

    return (
        <button
            className={`${styles.holdButton} ${holding ? styles.holding : ''}`}
            type="button"
            disabled={disabled}
            aria-label="Hold to cancel this order"
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onKeyDown={(event) => {
                if (event.key === ' ' || event.key === 'Enter') {
                    event.preventDefault();
                    startHold();
                }
            }}
            onKeyUp={(event) => {
                if (event.key === ' ' || event.key === 'Enter') stopHold();
            }}
            onBlur={stopHold}
        >
            <span className={styles.holdProgress} aria-hidden="true" />
            <span className={styles.holdLabel}>
                <FiXCircle aria-hidden="true" />
                {disabled ? 'Cancelling…' : holding ? 'Keep holding to cancel' : 'Hold to cancel'}
            </span>
        </button>
    );
}
