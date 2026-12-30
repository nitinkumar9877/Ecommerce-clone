'use client';

import { useState, useSyncExternalStore } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';
import styles from './theme-control.module.scss';

const themeStorageKey = 'shopsphere-theme';

function subscribeToTheme(onChange) {
    window.addEventListener('shopsphere-theme-change', onChange);
    return () => window.removeEventListener('shopsphere-theme-change', onChange);
}

function getCurrentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export default function ThemeControl() {
    const theme = useSyncExternalStore(subscribeToTheme, getCurrentTheme, () => 'light');
    const [storageMessage, setStorageMessage] = useState('');
    const Icon = theme === 'dark' ? FiSun : FiMoon;

    const changeTheme = () => {
        const nextTheme = theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = nextTheme;
        window.dispatchEvent(new Event('shopsphere-theme-change'));

        try {
            window.localStorage.setItem(themeStorageKey, nextTheme);
            setStorageMessage('');
        } catch (error) {
            console.error('Unable to save the selected color theme.', error);
            setStorageMessage('Your theme changed, but this browser could not save the choice.');
        }
    };

    return (
        <div className={styles.themeControl}>
            <button
                type="button"
                className={styles.themeButton}
                onClick={changeTheme}
                aria-label={theme === 'dark' ? 'Switch to light appearance' : 'Switch to dark appearance'}
                aria-pressed={theme === 'dark'}
                title={theme === 'dark' ? 'Light appearance' : 'Dark appearance'}
            >
                <Icon aria-hidden="true" />
            </button>
            <span className={styles.visuallyHidden} role="status" aria-live="polite">{storageMessage}</span>
        </div>
    );
}
