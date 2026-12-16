'use client'

import { useState } from 'react'
import styles from '../styles/register-form.module.scss'
import { FiMail, FiLock, FiUser, FiEye, FiEyeOff, FiCheck, FiAlertCircle, FiArrowRight } from 'react-icons/fi'
import Link from 'next/link';

const passwordRules = [
    { label: 'At least 8 characters', test: (v) => v.length >= 8 },
    { label: 'One uppercase letter', test: (v) => /[A-Z]/.test(v) },
    { label: 'One lowercase letter', test: (v) => /[a-z]/.test(v) },
    { label: 'One number', test: (v) => /[0-9]/.test(v) },
    { label: 'One special character', test: (v) => /[@$!%*?&]/.test(v) },
]

const initialErrors = {
    username: '',
    name: '',
    email: '',
    password: '',
    phoneNum: '',
    confirmPassword: '',
    terms: '',
}

export default function RegisterForm({ onRegister }) {
    const [formData, setFormData] = useState({
        username: '',
        name: '',
        email: '',
        password: '',
        phoneNum: '',
        confirmPassword: '',
        terms: false,
    })
    const [errors, setErrors] = useState(initialErrors)
    const [serverError, setServerError] = useState(null)
    const [touched, setTouched] = useState({})
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitStatus, setSubmitStatus] = useState(null)

    const validateField = (name, value, password = formData.password) => {
        switch (name) {
            case 'username':
                return value.trim().length < 3 || value.trim().length > 30
                    ? 'Username must be between 3 and 30 characters'
                    : ''
            case 'name':
                return value.trim().length < 3 || value.trim().length > 100
                    ? 'Name must be between 3 and 100 characters'
                    : ''
            case 'email':
                return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'Enter a valid email address' : ''
            case 'password':
                if (value.length === 0) return 'Password is required'
                const failed = passwordRules.filter(r => !r.test(value))
                return failed.length > 0 ? `Must include: ${failed.map(r => r.label).join(', ')}` : ''
            case 'phoneNum':
                return !/^[0-9]{10}$/.test(value.trim())
                    ? 'Phone number must contain exactly 10 digits'
                    : ''
            case 'confirmPassword':
                return value !== password ? 'Passwords do not match' : ''
            case 'terms':
                return !value ? 'You must agree to the terms and conditions' : ''
            default:
                return ''
        }
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target
        const newValue = type === 'checkbox' ? checked : value
        setFormData(prev => ({ ...prev, [name]: newValue }))
        setServerError('')

        if (touched[name]) {
            setErrors(prev => ({ ...prev, [name]: validateField(name, newValue) }))
        }
        if (name === 'password' && touched.confirmPassword) {
            setErrors(prev => ({
                ...prev,
                confirmPassword: validateField('confirmPassword', formData.confirmPassword, newValue),
            }))
        }
    }

    const handleBlur = (e) => {
        const { name, value } = e.target
        setTouched(prev => ({ ...prev, [name]: true }))
        setErrors(prev => ({ ...prev, [name]: validateField(name, value) }))
    }
    const handleSubmit = async (e) => {
        e.preventDefault();

        const newErrors = {};
        let hasErrors = false;

        Object.keys(formData).forEach((key) => {
            const error = validateField(key, formData[key]);

            if (error) {
                newErrors[key] = error;
                hasErrors = true;
            }
        });

        setTouched(
            Object.keys(formData).reduce(
                (acc, key) => ({ ...acc, [key]: true }),
                {}
            )
        );
        setErrors(newErrors);

        if (hasErrors) return;

        setIsSubmitting(true);
        setSubmitStatus(null);
        setServerError('');

        // Do not send confirmPassword or terms to the backend.
        const payload = {
            username: formData.username.trim(),
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            phoneNum: formData.phoneNum.trim(),
        };

        try {
            await onRegister(payload);

            setSubmitStatus("success");
            setFormData({
                username: "",
                name: "",
                email: "",
                password: "",
                phoneNum: "",
                confirmPassword: "",
                terms: false,
            });
            setTouched({});
        } catch (error) {
            const data = error.response?.data;
            const message =
                (typeof data === 'string' ? data : data?.error || data?.message) ||
                error.message ||
                "Something went wrong. Please try again.";

            setServerError(message);
            setSubmitStatus("error");
        } finally {
            setIsSubmitting(false);
        }
    };
    const passwordStrength = passwordRules.filter(r => r.test(formData.password)).length
    const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong']
    const strengthColors = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#16a34a']

    return (
        <section className={styles.wrapper} aria-labelledby="register-heading">
            <div className={styles.card}>
                <header className={styles.header}>
                    <h1 id="register-heading" className={styles.title}>Create Account</h1>
                    <p className={styles.subtitle}>Join ShopSphere and start your shopping journey</p>
                </header>

                {submitStatus === 'success' && (
                    <div className={styles.successMessage} role="alert">
                        <FiCheck className={styles.successIcon} size={20} aria-hidden="true" />
                        <span>Account created successfully.</span>
                    </div>
                )}

                {submitStatus === 'error' && (
                    <div className={styles.errorMessage} role="alert">
                        <FiAlertCircle className={styles.errorIcon} size={20} aria-hidden="true" />
                        <span>{serverError}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate className={styles.form}>
                    <div className={styles.nameRow}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="username" className={styles.label}>
                                Username <span className={styles.required} aria-hidden="true">*</span>
                            </label>
                            <div className={styles.inputWrapper}>
                                <FiUser className={styles.inputIcon} size={18} aria-hidden="true" />
                                <input
                                    type="text"
                                    id="username"
                                    name="username"
                                    value={formData.username}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`${styles.input} ${touched.username && errors.username ? styles.inputError : ''}`}
                                    placeholder="yourusername"
                                    autoComplete="username"
                                    maxLength={30}
                                    disabled={isSubmitting}
                                    aria-invalid={touched.username && !!errors.username}
                                    aria-describedby={touched.username && errors.username ? 'username-error' : undefined}
                                />
                            </div>
                            {touched.username && errors.username && (
                                <p id="username-error" className={styles.errorText} role="alert">
                                    <FiAlertCircle size={14} aria-hidden="true" /> {errors.username}
                                </p>
                            )}
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="name" className={styles.label}>
                                Name <span className={styles.required} aria-hidden="true">*</span>
                            </label>
                            <div className={styles.inputWrapper}>
                                <FiUser className={styles.inputIcon} size={18} aria-hidden="true" />
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`${styles.input} ${touched.name && errors.name ? styles.inputError : ''}`}
                                    placeholder="Your full name"
                                    autoComplete="name"
                                    maxLength={100}
                                    disabled={isSubmitting}
                                    aria-invalid={touched.name && !!errors.name}
                                    aria-describedby={touched.name && errors.name ? 'name-error' : undefined}
                                />
                            </div>
                            {touched.name && errors.name && (
                                <p id="name-error" className={styles.errorText} role="alert">
                                    <FiAlertCircle size={14} aria-hidden="true" /> {errors.name}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="email" className={styles.label}>
                            Email Address <span className={styles.required} aria-hidden="true">*</span>
                        </label>
                        <div className={styles.inputWrapper}>
                            <FiMail className={styles.inputIcon} size={18} aria-hidden="true" />
                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={`${styles.input} ${touched.email && errors.email ? styles.inputError : ''}`}
                                placeholder="you@example.com"
                                autoComplete="email"
                                disabled={isSubmitting}
                                aria-invalid={touched.email && !!errors.email}
                                aria-describedby={touched.email && errors.email ? 'email-error' : undefined}
                            />
                        </div>
                        {touched.email && errors.email && (
                            <p id="email-error" className={styles.errorText} role="alert">
                                <FiAlertCircle size={14} aria-hidden="true" /> {errors.email}
                            </p>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="phoneNum" className={styles.label}>
                            Phone Number <span className={styles.required} aria-hidden="true">*</span>
                        </label>
                        <div className={styles.inputWrapper}>
                            <FiUser className={styles.inputIcon} size={18} aria-hidden="true" />
                            <input
                                type="tel"
                                id="phoneNum"
                                name="phoneNum"
                                value={formData.phoneNum}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={`${styles.input} ${touched.phoneNum && errors.phoneNum ? styles.inputError : ''}`}
                                placeholder="e.g., 9876543210"
                                autoComplete="tel"
                                inputMode="numeric"
                                maxLength={10}
                                disabled={isSubmitting}
                                aria-invalid={touched.phoneNum && !!errors.phoneNum}
                                aria-describedby={touched.phoneNum && errors.phoneNum ? 'phoneNum-error' : undefined}
                            />
                        </div>
                        {touched.phoneNum && errors.phoneNum && (
                            <p id="phoneNum-error" className={styles.errorText} role="alert">
                                <FiAlertCircle size={14} aria-hidden="true" /> {errors.phoneNum}
                            </p>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="password" className={styles.label}>
                            Password <span className={styles.required} aria-hidden="true">*</span>
                        </label>
                        <div className={styles.inputWrapper}>
                            <FiLock className={styles.inputIcon} size={18} aria-hidden="true" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={`${styles.input} ${touched.password && errors.password ? styles.inputError : ''}`}
                                placeholder="Create a strong password"
                                autoComplete="new-password"
                                disabled={isSubmitting}
                                aria-invalid={touched.password && !!errors.password}
                                aria-describedby={touched.password && errors.password ? 'password-error' : 'password-hint'}
                            />
                            <button
                                type="button"
                                className={styles.toggleButton}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                aria-pressed={showPassword}
                            >
                                {showPassword ? <FiEyeOff size={18} aria-hidden="true" /> : <FiEye size={18} aria-hidden="true" />}
                            </button>
                        </div>
                        {touched.password && errors.password && (
                            <p id="password-error" className={styles.errorText} role="alert">
                                <FiAlertCircle size={14} aria-hidden="true" /> {errors.password}
                            </p>
                        )}
                        {!touched.password && formData.password && (
                            <p id="password-hint" className={styles.hintText}>
                                <FiAlertCircle size={14} aria-hidden="true" /> {passwordRules.filter(r => !r.test(formData.password)).length} of {passwordRules.length} requirements met
                            </p>
                        )}

                        {formData.password && (
                            <div className={styles.strengthMeter} role="progressbar" aria-valuenow={passwordStrength} aria-valuemin={0} aria-valuemax={passwordRules.length} aria-label="Password strength">
                                <div className={styles.strengthBars}>
                                    {passwordRules.map((_, i) => (
                                        <div
                                            key={i}
                                            className={`${styles.strengthBar} ${i < passwordStrength ? styles.strengthBarFilled : ''}`}
                                            style={{ backgroundColor: i < passwordStrength ? strengthColors[passwordStrength - 1] : 'transparent' }}
                                        />
                                    ))}
                                </div>
                                <span className={styles.strengthLabel} style={{ color: strengthColors[Math.max(0, passwordStrength - 1)] }}>
                                    {strengthLabels[Math.max(0, passwordStrength - 1)]}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className={styles.fieldGroup}>
                        <label htmlFor="confirmPassword" className={styles.label}>
                            Confirm Password <span className={styles.required} aria-hidden="true">*</span>
                        </label>
                        <div className={styles.inputWrapper}>
                            <FiLock className={styles.inputIcon} size={18} aria-hidden="true" />
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                id="confirmPassword"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={`${styles.input} ${touched.confirmPassword && errors.confirmPassword ? styles.inputError : ''}`}
                                placeholder="Confirm your password"
                                autoComplete="new-password"
                                disabled={isSubmitting}
                                aria-invalid={touched.confirmPassword && !!errors.confirmPassword}
                                aria-describedby={touched.confirmPassword && errors.confirmPassword ? 'confirmPassword-error' : undefined}
                            />
                            <button
                                type="button"
                                className={styles.toggleButton}
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                aria-pressed={showConfirmPassword}
                            >
                                {showConfirmPassword ? <FiEyeOff size={18} aria-hidden="true" /> : <FiEye size={18} aria-hidden="true" />}
                            </button>
                        </div>
                        {touched.confirmPassword && errors.confirmPassword && (
                            <p id="confirmPassword-error" className={styles.errorText} role="alert">
                                <FiAlertCircle size={14} aria-hidden="true" /> {errors.confirmPassword}
                            </p>
                        )}
                    </div>

                    <div className={styles.fieldGroup} style={{ marginTop: '4px' }}>
                        <div className={styles.checkboxWrapper}>
                            <input
                                type="checkbox"
                                id="terms"
                                name="terms"
                                checked={formData.terms}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={styles.checkbox}
                                disabled={isSubmitting}
                                aria-invalid={touched.terms && !!errors.terms}
                                aria-describedby={touched.terms && errors.terms ? 'terms-error' : undefined}
                            />
                            <label htmlFor="terms" className={styles.checkboxLabel}>
                                I agree to the <Link href="/terms" className={styles.link}>Terms of Service</Link> and <Link href="/privacy" className={styles.link}>Privacy Policy</Link>
                                <span className={styles.required} aria-hidden="true">*</span>
                            </label>
                        </div>
                        {touched.terms && errors.terms && (
                            <p id="terms-error" className={styles.errorText} role="alert">
                                <FiAlertCircle size={14} aria-hidden="true" /> {errors.terms}
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        className={styles.submitButton}
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <span className={styles.spinner} aria-hidden="true"></span>
                                Creating account...
                            </>
                        ) : (
                            <>
                                Create Account
                                <FiArrowRight size={18} aria-hidden="true" />
                            </>
                        )}
                    </button>
                </form>

                <footer className={styles.footer}>
                    <p>Already have an account? <Link href="/login" className={styles.link}>Sign in</Link></p>
                </footer>
            </div>
        </section>
    )
}
