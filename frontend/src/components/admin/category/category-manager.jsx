'use client';

import { useEffect, useState } from 'react';
import { FiAlertCircle, FiCheck, FiPlus, FiTag, FiTrash2 } from 'react-icons/fi';
import { categoryAPIs } from '@/services/catalog.services';
import styles from './management.module.scss';

function getError(error) {
    const data = error.response?.data;
    return data?.message || data?.error || error.message || 'Category request failed.';
}

export default function CategoryManager() {
    const [categories, setCategories] = useState([]);
    const [categoryType, setCategoryType] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        let active = true;
        categoryAPIs.getAll()
            .then((result) => {
                if (!Array.isArray(result?.data)) {
                    throw new Error('The category list response was invalid.');
                }
                if (active) setCategories(result.data);
            })
            .catch((requestError) => {
                if (active) setError(getError(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const createCategory = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');
        try {
            const result = await categoryAPIs.create({ categoryType: categoryType.trim(), description: description.trim() });
            if (!result?.data?._id) {
                throw new Error('The new category was not returned by the server.');
            }
            setCategories((current) => [...current, result.data]);
            setCategoryType('');
            setDescription('');
            setSuccess('Category created successfully.');
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSaving(false);
        }
    };

    const deleteCategory = async (category) => {
        if (!window.confirm(`Delete "${category.categoryType}"?`)) return;
        setBusyId(category._id);
        setError('');
        setSuccess('');
        try {
            await categoryAPIs.delete(category._id);
            setCategories((current) => current.filter((item) => item._id !== category._id));
            setSuccess(`${category.categoryType} deleted.`);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusyId('');
        }
    };

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <header className={styles.header} data-admin-reveal>
                    <div>
                        <p className={styles.eyebrow}>Admin dashboard</p>
                        <h1>Product categories</h1>
                        <p className={styles.subtitle}>Create categories for products and remove categories you no longer need.</p>
                    </div>
                    {!loading && <span className={styles.badge}>{categories.length} categories</span>}
                </header>

                {error && <div className={styles.alert} role="alert"><FiAlertCircle aria-hidden="true" /> {error}</div>}
                {success && <div className={styles.success} role="status"><FiCheck aria-hidden="true" /> {success}</div>}

                <form className={styles.form} onSubmit={createCategory} data-admin-reveal>
                    <h2><FiPlus aria-hidden="true" /> Add a category</h2>
                    <div className={styles.grid}>
                        <label>
                            Category name
                            <input
                                value={categoryType}
                                onChange={(event) => setCategoryType(event.target.value)}
                                minLength={3}
                                maxLength={60}
                                required
                                placeholder="e.g. Home & Living"
                            />
                        </label>
                        <label>
                            Description
                            <input
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                maxLength={300}
                                placeholder="Optional short description"
                            />
                        </label>
                    </div>
                    <button className={styles.button} type="submit" disabled={saving}>
                        {saving ? 'Creating...' : 'Create category'}
                    </button>
                </form>

                <section className={styles.panel} aria-label="Category list" style={{ marginTop: '1.25rem' }} data-admin-reveal>
                    <h2><FiTag aria-hidden="true" /> All categories</h2>
                    {loading ? <p className={styles.loading}>Loading categories...</p> : categories.length === 0 ? (
                        <p className={styles.subtitle}>No categories have been created yet.</p>
                    ) : (
                        <div className={styles.list}>
                            {categories.map((category, index) => (
                                <article
                                    className={styles.row}
                                    key={category._id}
                                    data-admin-reveal
                                    style={{ '--reveal-delay': `${Math.min(index, 8) * 45}ms` }}
                                >
                                    <div>
                                        <h3>{category.categoryType}</h3>
                                        <p>{category.description || 'No description'}</p>
                                    </div>
                                    <button
                                        className={styles.dangerButton}
                                        type="button"
                                        disabled={busyId === category._id}
                                        onClick={() => deleteCategory(category)}
                                    >
                                        <FiTrash2 aria-hidden="true" /> {busyId === category._id ? 'Deleting...' : 'Delete'}
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
