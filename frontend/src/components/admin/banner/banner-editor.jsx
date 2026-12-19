'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiArrowLeft, FiCheck, FiImage, FiTrash2, FiUpload } from 'react-icons/fi';
import { bannerAPIs } from '@/services/banner.services';
import styles from './banner-editor.module.scss';

const initialForm = {
    title: '',
    description: '',
    buttonText: 'Shop Now',
    buttonLink: '/products',
    status: 'draft',
};

function getError(error) {
    const data = error.response?.data;
    const validationErrors = data?.errors?.map((item) => item.message).join(' ');
    return validationErrors || data?.message || data?.error || error.message || 'Unable to save the banner.';
}

export default function BannerEditor({ bannerId }) {
    const router = useRouter();
    const isEditing = Boolean(bannerId);
    const [form, setForm] = useState(initialForm);
    const [banner, setBanner] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const previewObjectUrl = useRef('');
    const [loading, setLoading] = useState(isEditing);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (!isEditing) return undefined;
        let active = true;

        bannerAPIs.getAll()
            .then((result) => {
                if (!active) return;
                const foundBanner = result.data?.find((item) => String(item._id) === String(bannerId));
                if (!foundBanner) {
                    setError('Banner not found.');
                    return;
                }
                setBanner(foundBanner);
                setForm({
                    title: foundBanner.title || '',
                    description: foundBanner.description || '',
                    buttonText: foundBanner.buttonText || 'Shop Now',
                    buttonLink: foundBanner.buttonLink || '/products',
                    status: foundBanner.status || 'draft',
                });
                setImagePreview(foundBanner.image?.url || '');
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
    }, [bannerId, isEditing]);

    useEffect(() => () => {
        if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    }, []);

    const selectImage = (file) => {
        if (previewObjectUrl.current) {
            URL.revokeObjectURL(previewObjectUrl.current);
            previewObjectUrl.current = '';
        }
        setImageFile(file);
        const objectUrl = file ? URL.createObjectURL(file) : '';
        previewObjectUrl.current = objectUrl;
        setImagePreview(objectUrl || banner?.image?.url || '');
    };

    const updateField = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setError('');
        setSuccess('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (isEditing) {
                await bannerAPIs.patch(bannerId, form);
                if (imageFile) {
                    const imageData = new FormData();
                    imageData.append('banner', imageFile);
                    const result = await bannerAPIs.patchImage(bannerId, imageData);
                    if (previewObjectUrl.current) {
                        URL.revokeObjectURL(previewObjectUrl.current);
                        previewObjectUrl.current = '';
                    }
                    setBanner(result.data);
                    setImageFile(null);
                    setImagePreview(result.data?.image?.url || imagePreview);
                } else {
                    setBanner((current) => ({ ...current, ...form }));
                }
                setSuccess('Banner updated successfully.');
            } else {
                const bannerData = new FormData();
                Object.entries(form).forEach(([key, value]) => bannerData.append(key, value));
                if (imageFile) bannerData.append('banner', imageFile);
                await bannerAPIs.post(bannerData);
                router.push('/admin/banners');
                return;
            }
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!window.confirm(`Delete "${banner.title}"? This cannot be undone.`)) return;
        setDeleting(true);
        setError('');
        try {
            await bannerAPIs.delete(bannerId);
            router.push('/admin/banners');
        } catch (requestError) {
            setError(getError(requestError));
            setDeleting(false);
        }
    };

    if (loading) {
        return <main className={styles.page}><p className={styles.loading}>Loading banner...</p></main>;
    }

    if (isEditing && !banner) {
        return (
            <main className={styles.page}>
                <section className={styles.form}>
                    <div className={styles.error} role="alert">
                        <FiAlertCircle aria-hidden="true" /> {error || 'Banner not found.'}
                    </div>
                    <Link className={styles.backLink} href="/admin/banners">
                        <FiArrowLeft aria-hidden="true" /> Back to all banners
                    </Link>
                </section>
            </main>
        );
    }

    return (
        <main className={styles.page}>
            <form className={styles.form} onSubmit={handleSubmit}>
                <header className={styles.header}>
                    <div>
                        <Link className={styles.backLink} href="/admin/banners">
                            <FiArrowLeft aria-hidden="true" /> All banners
                        </Link>
                        <p className={styles.eyebrow}>Homepage</p>
                        <h1>{isEditing ? 'Edit banner' : 'Create banner'}</h1>
                        <p className={styles.subtitle}>
                            {isEditing ? 'Update the content, visibility, or image for this banner.' : 'Add a new banner to your storefront.'}
                        </p>
                    </div>
                    {isEditing && banner && (
                        <span className={banner.status === 'published' ? styles.publishedBadge : styles.draftBadge}>
                            <span />
                            {banner.status === 'published' ? 'Published' : 'Draft'}
                        </span>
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
                    <h2>Banner details</h2>
                    <div className={styles.grid}>
                        <label className={styles.fullWidth}>
                            Title
                            <input name="title" value={form.title} onChange={updateField} required maxLength={120} />
                        </label>
                        <label className={styles.fullWidth}>
                            Description
                            <textarea name="description" value={form.description} onChange={updateField} required rows={4} maxLength={500} />
                        </label>
                        <label>
                            Button text
                            <input name="buttonText" value={form.buttonText} onChange={updateField} maxLength={40} />
                        </label>
                        <label>
                            Button link
                            <input name="buttonLink" value={form.buttonLink} onChange={updateField} required placeholder="/products" />
                        </label>
                        <label>
                            Visibility
                            <select name="status" value={form.status} onChange={updateField}>
                                <option value="draft">Draft — hidden from shoppers</option>
                                <option value="published">Published — visible to shoppers</option>
                            </select>
                        </label>
                    </div>
                </section>

                <section className={styles.section} data-admin-reveal>
                    <h2>Banner image</h2>
                    <label className={styles.fileField}>
                        <span className={styles.uploadPrompt}>
                            <FiUpload aria-hidden="true" />
                            <span>
                                <strong>{imageFile ? imageFile.name : isEditing ? 'Choose a replacement image' : 'Choose a banner image'}</strong>
                                <small>JPEG, PNG, or WebP · maximum 2 MB</small>
                            </span>
                        </span>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            required={!isEditing}
                            onChange={(event) => {
                                selectImage(event.target.files?.[0] || null);
                                setError('');
                                setSuccess('');
                            }}
                        />
                    </label>
                    {imagePreview ? (
                        <div className={styles.preview}>
                            <img src={imagePreview} alt="Banner preview" />
                        </div>
                    ) : (
                        <div className={styles.noPreview}><FiImage aria-hidden="true" /> Image preview will appear here</div>
                    )}
                </section>

                <footer className={styles.actions} data-admin-reveal>
                    {isEditing && (
                        <button
                            className={styles.deleteButton}
                            type="button"
                            onClick={handleDelete}
                            disabled={saving || deleting}
                        >
                            <FiTrash2 aria-hidden="true" />
                            {deleting ? 'Deleting...' : 'Delete banner'}
                        </button>
                    )}
                    <div className={styles.formActions}>
                        <Link className={styles.cancelButton} href="/admin/banners">Cancel</Link>
                        <button className={styles.submitButton} type="submit" disabled={saving || deleting}>
                            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create banner'}
                        </button>
                    </div>
                </footer>
            </form>
        </main>
    );
}
