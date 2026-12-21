'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
    FiAlertCircle,
    FiArrowLeft,
    FiArrowRight,
    FiCheckCircle,
    FiImage,
    FiPlus,
    FiUploadCloud,
} from 'react-icons/fi';
import { useSeller } from '@/context/seller-context';
import { productAPIs } from '@/services/product.services';
import styles from '@/components/styles/seller/seller-product-form.module.scss';

function getError(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to create the product.';
}

export default function ProductCreateForm() {
    const { categories, loading, error: storeError, refreshSellerData } = useSeller();
    const [files, setFiles] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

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
            const result = await productAPIs.create(formData);
            if (result?.success === false) {
                throw new Error(result.message || 'The product could not be created.');
            }
            setSuccess(result?.message || 'Product created. Your catalog is refreshing.');
            form.reset();
            setFiles([]);
            refreshSellerData();
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <Link className={styles.backLink} href="/me-seller/products"><FiArrowLeft aria-hidden="true" /> Back to products</Link>
                <header className={styles.pageHeader} data-seller-reveal>
                    <span className={styles.headerIcon}><FiPlus aria-hidden="true" /></span>
                    <div>
                        <p className={styles.eyebrow}>Build your catalog</p>
                        <h1>Create a product</h1>
                        <p className={styles.subtitle}>Add clear details and great images so customers can find your product.</p>
                    </div>
                </header>

                {(error || storeError) && (
                    <div className={styles.alert} role="alert">
                        <FiAlertCircle aria-hidden="true" /> {error || storeError}
                    </div>
                )}
                {success && <div className={styles.success} role="status"><FiCheckCircle aria-hidden="true" /> {success}</div>}

                <form className={styles.formPanel} onSubmit={submitProduct} data-seller-reveal>
                    <section className={styles.formSection}>
                        <div className={styles.sectionHeading}>
                            <span>01</span>
                            <div><h2>Product details</h2><p>Tell shoppers what makes it worth discovering.</p></div>
                        </div>
                        <div className={styles.grid}>
                            <label className={`${styles.label} ${styles.fullWidth}`}>
                                Product name
                                <input className={styles.input} name="productName" required minLength={3} maxLength={150} placeholder="e.g. Everyday ceramic mug" />
                            </label>
                            <label className={`${styles.label} ${styles.fullWidth}`}>
                                Description
                                <textarea className={styles.input} name="description" rows={5} maxLength={5000} required placeholder="Describe the product, its materials, and what customers should know." />
                            </label>
                            <label className={styles.label}>
                                Price
                                <span className={styles.inputWithPrefix}><span>$</span><input className={styles.input} name="price" type="number" min="0.01" step="0.01" required placeholder="0.00" /></span>
                            </label>
                            <label className={styles.label}>
                                Stock quantity
                                <input className={styles.input} name="stock" type="number" min="1" step="1" required placeholder="How many are available?" />
                            </label>
                            <label className={`${styles.label} ${styles.fullWidth}`}>
                                Category
                                <select className={styles.input} name="category" required disabled={loading || categories.length === 0} defaultValue="">
                                    <option value="" disabled>{loading ? 'Loading categories...' : 'Choose a category'}</option>
                                    {categories.map((category) => (
                                        <option key={category._id} value={category._id}>{category.categoryType}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </section>

                    <section className={styles.formSection}>
                        <div className={styles.sectionHeading}>
                            <span>02</span>
                            <div><h2>Product images</h2><p>Upload up to 5 JPEG, PNG, or WebP images. Maximum 2 MB each.</p></div>
                        </div>
                        <label className={styles.uploadBox}>
                            <span className={styles.uploadIcon}><FiUploadCloud aria-hidden="true" /></span>
                            <strong>{files.length ? `${files.length} image${files.length === 1 ? '' : 's'} selected` : 'Choose product images'}</strong>
                            <small>Click to browse your device</small>
                            <input
                                className={styles.fileInput}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                required
                                onChange={chooseFiles}
                            />
                        </label>
                        {files.length > 0 && (
                            <div className={styles.selectedFiles}>
                                {files.map((file) => <span key={`${file.name}-${file.lastModified}`}><FiImage aria-hidden="true" /> {file.name}</span>)}
                            </div>
                        )}
                    </section>

                    {!loading && categories.length === 0 && (
                        <p className={styles.notice}>A product category is required before you can publish a listing.</p>
                    )}
                    <footer className={styles.formFooter}>
                        <p>Your product will be created using your seller account.</p>
                        <button className={styles.primaryButton} type="submit" disabled={saving || loading || categories.length === 0}>
                            {saving ? 'Creating product...' : 'Create product'} <FiArrowRight aria-hidden="true" />
                        </button>
                    </footer>
                </form>
            </div>
        </main>
    );
}
