'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiAlertCircle, FiArrowLeft, FiCheck, FiUpload } from 'react-icons/fi';
import { categoryAPIs, productAPIs } from '@/services/catalog.services';
import styles from '../admin/management.module.scss';

function getError(error) {
    const data = error.response?.data;
    return data?.message || data?.error || error.message || 'Unable to create product.';
}

export default function ProductCreateForm() {
    const [categories, setCategories] = useState([]);
    const [files, setFiles] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        let active = true;
        categoryAPIs.getAll()
            .then((result) => {
                if (active) setCategories(result.data || []);
            })
            .catch((requestError) => {
                if (active) setError(getError(requestError));
            })
            .finally(() => {
                if (active) setLoadingCategories(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const submitProduct = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');
        const form = event.currentTarget;
        const formData = new FormData(form);
        formData.delete('images');
        files.forEach((file) => formData.append('images', file));
        try {
            await productAPIs.create(formData);
            setSuccess('Product created successfully.');
            form.reset();
            setFiles([]);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSaving(false);
        }
    };

    const chooseFiles = (event) => {
        const selected = Array.from(event.target.files || []);
        if (selected.length > 5) {
            setError('Choose no more than 5 product images.');
            event.target.value = '';
            setFiles([]);
            return;
        }
        const tooLarge = selected.find((file) => file.size > 2 * 1024 * 1024);
        if (tooLarge) {
            setError(`${tooLarge.name} is larger than the 2 MB upload limit.`);
            event.target.value = '';
            setFiles([]);
            return;
        }
        setError('');
        setFiles(selected);
    };

    return (
        <main className={styles.page}>
            <form className={styles.form} onSubmit={submitProduct}>
                <header>
                    <Link href="/" className={styles.secondaryButton}><FiArrowLeft aria-hidden="true" /> Back to shop</Link>
                    <p className={styles.eyebrow} style={{ marginTop: '1rem' }}>Seller tools</p>
                    <h1>Create a product</h1>
                    <p className={styles.subtitle}>Add product details and up to five images to your store.</p>
                </header>

                {error && <div className={styles.alert} role="alert"><FiAlertCircle aria-hidden="true" /> {error}</div>}
                {success && <div className={styles.success} role="status"><FiCheck aria-hidden="true" /> {success}</div>}

                <div className={styles.grid}>
                    <label className={styles.wide}>
                        Product name
                        <input name="productName" required minLength={3} maxLength={150} />
                    </label>
                    <label className={styles.wide}>
                        Description
                        <textarea name="description" rows={4} maxLength={5000} required />
                    </label>
                    <label>
                        Price
                        <input name="price" type="number" min="0.01" step="0.01" required />
                    </label>
                    <label>
                        Stock
                        <input name="stock" type="number" min="1" step="1" required />
                    </label>
                    <label className={styles.wide}>
                        Category
                        <select name="category" required disabled={loadingCategories || categories.length === 0} defaultValue="">
                            <option value="" disabled>{loadingCategories ? 'Loading categories...' : 'Choose a category'}</option>
                            {categories.map((category) => (
                                <option key={category._id} value={category._id}>{category.categoryType}</option>
                            ))}
                        </select>
                    </label>
                    <label className={styles.wide}>
                        Product images
                        <span className={styles.filePick}>
                            <FiUpload aria-hidden="true" />
                            {files.length ? `${files.length} image${files.length === 1 ? '' : 's'} selected` : 'Choose JPEG, PNG, or WebP images'}
                        </span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" multiple required onChange={chooseFiles} />
                        <small className={styles.subtitle}>Up to 5 images, maximum 2 MB each.</small>
                    </label>
                </div>

                <button className={styles.button} type="submit" disabled={saving || loadingCategories || categories.length === 0}>
                    {saving ? 'Creating product...' : 'Create product'}
                </button>
            </form>
        </main>
    );
}
