'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useState } from 'react';
import { FiAlertCircle, FiArrowLeft, FiCheckCircle, FiImage, FiUploadCloud } from 'react-icons/fi';
import { useSeller } from '@/context/seller-context';
import { productAPIs } from '@/services/product.services';
import styles from '@/components/styles/seller/seller-product-form.module.scss';

function getError(error) {
    const data = error?.response?.data;
    return data?.message || data?.error || error?.message || 'Unable to update this product.';
}

export default function ProductEditForm({ productId }) {
    const {
        products,
        categories,
        error: storeError,
        loading,
        refreshSellerData,
        updateProduct,
    } = useSeller();
    const product = products.find((item) => String(item._id) === String(productId));
    const [files, setFiles] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const chooseFiles = (event) => {
        const selected = Array.from(event.target.files || []);
        if (selected.length > 5 || selected.some((file) => file.size > 2 * 1024 * 1024)) {
            setError('Choose no more than 5 images, each no larger than 2 MB.');
            event.target.value = '';
            setFiles([]);
            return;
        }
        setError('');
        setFiles(selected);
    };

    const saveContent = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');
        const formData = new FormData(event.currentTarget);
        const payload = Object.fromEntries(formData.entries());
        payload.price = Number(payload.price);
        payload.stock = Number(payload.stock);
        try {
            const result = await productAPIs.updateContent(productId, payload);
            if (!result?.updatedProduct?._id) {
                throw new Error('The updated product was not returned by the server.');
            }
            updateProduct(result.updatedProduct);
            setSuccess(result.message || 'Product details updated.');
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSaving(false);
        }
    };

    const saveImages = async (event) => {
        event.preventDefault();
        if (!files.length) return;
        setSaving(true);
        setError('');
        setSuccess('');
        const formData = new FormData();
        files.forEach((file) => formData.append('images', file));
        try {
            const result = await productAPIs.updateImage(productId, formData);
            if (!result?.updatedProduct?._id) {
                throw new Error('The updated product images were not returned by the server.');
            }
            updateProduct(result.updatedProduct);
            setFiles([]);
            setSuccess(result.message || 'Product images updated.');
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <main className={styles.page}><div className={styles.content}><p className={styles.loading}>Loading your product...</p></div></main>;
    }

    if (!product) {
        return (
            <main className={styles.page}>
                <div className={styles.content}>
                    <Link className={styles.backLink} href="/me-seller/products"><FiArrowLeft aria-hidden="true" /> Back to products</Link>
                    <div className={styles.notice} role="alert">
                        <FiAlertCircle aria-hidden="true" />
                        <div>
                            <h1>Product unavailable</h1>
                            <p>{storeError || 'This product is not in your seller catalog.'}</p>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <Link className={styles.backLink} href="/me-seller/products"><FiArrowLeft aria-hidden="true" /> Back to products</Link>
                <header className={styles.pageHeader} data-seller-reveal>
                    <span className={styles.headerIcon}><FiImage aria-hidden="true" /></span>
                    <div>
                        <p className={styles.eyebrow}>Product details</p>
                        <h1>Edit {product.productName}</h1>
                        <p className={styles.subtitle}>Changes save directly to your seller catalog.</p>
                    </div>
                </header>

                {(error || storeError) && <div className={styles.alert} role="alert"><FiAlertCircle aria-hidden="true" /> {error || storeError}</div>}
                {success && <div className={styles.success} role="status"><FiCheckCircle aria-hidden="true" /> {success}</div>}

                <form className={styles.formPanel} onSubmit={saveContent} data-seller-reveal>
                    <section className={styles.formSection}>
                        <div className={styles.sectionHeading}>
                            <span>01</span>
                            <div><h2>Product details</h2><p>Update the information shown to customers.</p></div>
                        </div>
                        <div className={styles.grid}>
                            <label className={`${styles.label} ${styles.fullWidth}`}>
                                Product name
                                <input className={styles.input} name="productName" defaultValue={product.productName} required minLength={3} maxLength={150} />
                            </label>
                            <label className={`${styles.label} ${styles.fullWidth}`}>
                                Description
                                <textarea className={styles.input} name="description" defaultValue={product.description} required maxLength={5000} rows={5} />
                            </label>
                            <label className={styles.label}>
                                Price
                                <span className={styles.inputWithPrefix}><span>$</span><input className={styles.input} name="price" type="number" min="0.01" step="0.01" defaultValue={product.price} required /></span>
                            </label>
                            <label className={styles.label}>
                                Stock quantity
                                <input className={styles.input} name="stock" type="number" min="0" step="1" defaultValue={product.stock} required />
                            </label>
                            <label className={`${styles.label} ${styles.fullWidth}`}>
                                Category
                                <select className={styles.input} name="category" defaultValue={product.category?._id || product.category} required>
                                    {categories.map((category) => <option key={category._id} value={category._id}>{category.categoryType}</option>)}
                                </select>
                            </label>
                        </div>
                        <footer className={styles.formFooter}>
                            <p>Product visibility: <strong>{product.isActive ? 'Active' : 'Paused'}</strong></p>
                            <button className={styles.primaryButton} type="submit" disabled={saving}>
                                {saving ? 'Saving...' : 'Save details'}
                            </button>
                        </footer>
                    </section>
                </form>

                <form className={styles.formPanel} onSubmit={saveImages} data-seller-reveal>
                    <section className={styles.formSection}>
                        <div className={styles.sectionHeading}>
                            <span>02</span>
                            <div><h2>Product images</h2><p>Upload up to 5 replacement images, 2 MB maximum each.</p></div>
                        </div>
                        {product.images?.length > 0 && (
                            <div className={styles.currentImages}>
                                {product.images.map((image, index) => (
                                    <div key={image._id || image.url || index}>
                                        {image.url ? <img src={image.url} alt={`${product.productName} image ${index + 1}`} /> : <FiImage aria-hidden="true" />}
                                    </div>
                                ))}
                            </div>
                        )}
                        <label className={styles.uploadBox}>
                            <span className={styles.uploadIcon}><FiUploadCloud aria-hidden="true" /></span>
                            <strong>{files.length ? `${files.length} replacement image${files.length === 1 ? '' : 's'} selected` : 'Choose replacement images'}</strong>
                            <small>Existing images will be replaced after save</small>
                            <input className={styles.fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={chooseFiles} />
                        </label>
                        {files.length > 0 && (
                            <div className={styles.selectedFiles}>
                                {files.map((file) => <span key={`${file.name}-${file.lastModified}`}><FiImage aria-hidden="true" /> {file.name}</span>)}
                            </div>
                        )}
                        <footer className={styles.formFooter}>
                            <p>Keep images clear and representative of the product.</p>
                            <button className={styles.primaryButton} type="submit" disabled={saving || !files.length}>
                                {saving ? 'Uploading...' : 'Replace images'}
                            </button>
                        </footer>
                    </section>
                </form>
            </div>
        </main>
    );
}
