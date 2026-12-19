'use client'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react';
import { FiAlertCircle, FiCheck, FiPlus, FiTrash2, FiUpload } from 'react-icons/fi';
import { headerAPIs } from '@/services/header.services';
import styles from '../../../components/styles/header-manager.module.scss';

const emptyAuthLinks = [
    { key: 'login', label: 'Login', path: '/login' },
    { key: 'registerCustomer', label: 'Register', path: '/user-register' },
    { key: 'registerSeller', label: 'Sell', path: '/seller-register' },
];

const emptyForm = {
    searchPlaceholder: 'Search products...',
    registerLabel: 'Register',
    navLinks: [
        { label: 'Home', path: '/', order: 0, isVisible: true },
        { label: 'Products', path: '/products', order: 1, isVisible: true },
    ],
    authLinks: emptyAuthLinks,
};

function getError(error) {
    const data = error.response?.data;
    return (typeof data === 'string' ? data : data?.error || data?.message) ||
        error.message ||
        'Unable to update the header.';
}

export default function HeaderManager() {
    const [formData, setFormData] = useState(emptyForm);
    const [logo, setLogo] = useState(null);
    const [currentLogo, setCurrentLogo] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        let active = true;

        headerAPIs.get()
            .then((result) => {
                if (!active) return;
                const header = result.data;
                if (header) {
                    setFormData({
                        searchPlaceholder: header.searchPlaceholder || emptyForm.searchPlaceholder,
                        registerLabel: header.registerLabel || emptyForm.registerLabel,
                        navLinks: header.navLinks?.length ? header.navLinks : emptyForm.navLinks,
                        authLinks: header.authLinks?.length === 3 ? header.authLinks : emptyAuthLinks,
                    });
                    setCurrentLogo(header.logo?.url || '');
                }
            })
            .catch((requestError) => {
                if (!active) return;
                if (requestError.response?.status !== 404) {
                    setError(getError(requestError));
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const updateField = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
        setSuccess('');
        setError('');
    };

    const updateNavLink = (index, field, value) => {
        setFormData((current) => ({
            ...current,
            navLinks: current.navLinks.map((link, linkIndex) =>
                linkIndex === index ? { ...link, [field]: value } : link
            ),
        }));
        setSuccess('');
    };

    const updateAuthLink = (index, field, value) => {
        setFormData((current) => ({
            ...current,
            authLinks: current.authLinks.map((link, linkIndex) =>
                linkIndex === index ? { ...link, [field]: value } : link
            ),
        }));
        setSuccess('');
    };

    const addNavLink = () => {
        if (formData.navLinks.length >= 5) return;
        setFormData((current) => ({
            ...current,
            navLinks: [
                ...current.navLinks,
                { label: '', path: '/', order: current.navLinks.length, isVisible: true },
            ],
        }));
    };

    const removeNavLink = (index) => {
        if (formData.navLinks.length <= 2) return;
        setFormData((current) => ({
            ...current,
            navLinks: current.navLinks
                .filter((_, linkIndex) => linkIndex !== index)
                .map((link, order) => ({ ...link, order })),
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError('');
        setSuccess('');

        const payload = new FormData();
        payload.append('searchPlaceholder', formData.searchPlaceholder);
        payload.append('registerLabel', formData.registerLabel);
        payload.append('navLinks', JSON.stringify(formData.navLinks));
        payload.append('authLinks', JSON.stringify(formData.authLinks));

        try {
            if (logo) {
                payload.append('logo', logo);
            } else if (currentLogo) {
                const logoResponse = await fetch(currentLogo);
                if (!logoResponse.ok) {
                    throw new Error('Unable to load the current logo. Choose a replacement and try again.');
                }

                const logoBlob = await logoResponse.blob();
                if (!logoBlob.type.startsWith('image/')) {
                    throw new Error('The current logo could not be uploaded. Choose a replacement and try again.');
                }

                const logoName = new URL(currentLogo).pathname.split('/').pop() || 'header-logo';
                payload.append('logo', logoBlob, logoName);
            } else {
                setError('Choose a header logo before saving.');
                setSubmitting(false);
                return;
            }

            const result = await headerAPIs.update(payload);
            setSuccess(result.message || 'Header updated successfully.');
            if (result.data?.logo?.url) setCurrentLogo(result.data.logo.url);
            setLogo(null);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <main className={styles.page}><p className={styles.loading}>Loading header settings...</p></main>;
    }

    return (
        <main className={styles.page}>
            <form className={styles.form} onSubmit={handleSubmit}>
                <header className={styles.header} data-admin-reveal>
                    <div>
                        <p className={styles.eyebrow}>Homepage</p>
                        <h1>Header settings</h1>
                    </div>
                    {currentLogo && (
                        <img src={currentLogo} alt="Current header logo" className={styles.logoPreview} />
                    )}
                </header>

                {success && (
                    <div className={styles.success} role="status">
                        <FiCheck aria-hidden="true" /> {success}
                    </div>
                )}
                {error && (
                    <div className={styles.error} role="alert">
                        <FiAlertCircle aria-hidden="true" /> {error}
                    </div>
                )}

                <section className={styles.section} data-admin-reveal>
                    <h2>Brand</h2>
                    <div className={styles.grid}>
                        <label>
                            Search placeholder
                            <input name="searchPlaceholder" value={formData.searchPlaceholder} onChange={updateField} maxLength={50} />
                        </label>
                        <label>
                            Register label
                            <input name="registerLabel" value={formData.registerLabel} onChange={updateField} maxLength={20} />
                        </label>
                        <label className={styles.fileField}>
                            Header logo
                            <span>
                                <FiUpload aria-hidden="true" /> {logo ? logo.name : 'Choose a JPEG, PNG, or WebP'}
                            </span>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                required={!currentLogo && !logo}
                                onChange={(event) => setLogo(event.target.files?.[0] || null)}
                            />
                        </label>
                    </div>
                </section>

                <section className={styles.section} data-admin-reveal>
                    <div className={styles.sectionHeading}>
                        <h2>Navigation links</h2>
                        <button type="button" onClick={addNavLink} disabled={formData.navLinks.length >= 5}>
                            <FiPlus aria-hidden="true" /> Add link
                        </button>
                    </div>
                    {formData.navLinks.map((link, index) => (
                        <div className={styles.linkRow} key={index}>
                            <label>
                                Label
                                <input
                                    value={link.label}
                                    onChange={(event) => updateNavLink(index, 'label', event.target.value)}
                                    maxLength={30}
                                />
                            </label>
                            <label>
                                Path
                                <input
                                    value={link.path}
                                    onChange={(event) => updateNavLink(index, 'path', event.target.value)}
                                />
                            </label>
                            <label>
                                Order
                                <input
                                    type="number"
                                    min="0"
                                    value={link.order || 0}
                                    onChange={(event) => updateNavLink(index, 'order', Number(event.target.value))}
                                />
                            </label>
                            <label className={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={link.isVisible !== false}
                                    onChange={(event) => updateNavLink(index, 'isVisible', event.target.checked)}
                                />
                                Visible
                            </label>
                            <button
                                type="button"
                                className={styles.removeButton}
                                onClick={() => removeNavLink(index)}
                                disabled={formData.navLinks.length <= 2}
                                aria-label={`Remove ${link.label || 'navigation'} link`}
                            >
                                <FiTrash2 aria-hidden="true" />
                            </button>
                        </div>
                    ))}
                </section>

                <section className={styles.section} data-admin-reveal>
                    <h2>Authentication links</h2>
                    {formData.authLinks.map((link, index) => (
                        <div className={styles.authRow} key={link.key}>
                            <span>{link.key}</span>
                            <label>
                                Label
                                <input
                                    value={link.label}
                                    onChange={(event) => updateAuthLink(index, 'label', event.target.value)}
                                    maxLength={30}
                                />
                            </label>
                            <label>
                                Path
                                <input
                                    value={link.path}
                                    onChange={(event) => updateAuthLink(index, 'path', event.target.value)}
                                />
                            </label>
                        </div>
                    ))}
                </section>

                <button type="submit" className={styles.submitButton} disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save header'}
                </button>
            </form>
        </main>
    );
}
