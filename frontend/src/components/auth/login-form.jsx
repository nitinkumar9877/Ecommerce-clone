'use client'

import { useState } from 'react'
import styles from '../styles/register-form.module.scss'
import { FiMail, FiLock, FiEye, FiEyeOff, FiCheck, FiAlertCircle, FiArrowRight } from 'react-icons/fi'
import Link from 'next/link';
const initialData = { email: '', password: '' }

const validateField = (name, value) => {
    switch (name) {
        case 'email':
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Enter a valid email address'
        case 'password':
            return value ? '' : 'Password is required'
        default:
            return ''
    }
}

export default function LoginForm({ onLogin }) {
    const [formData, setFormData] = useState(initialData)
    const [errors, setErrors] = useState({})
    const [touched, setTouched] = useState({})
    const [serverError, setServerError] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isSuccess, setIsSuccess] = useState(false)

    const handleChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
        setServerError('')
        if (touched[name]) {
            setErrors(prev => ({ ...prev, [name]: validateField(name, value) }))
        }
    }

    const handleBlur = (e) => {
        const { name, value } = e.target
        setTouched(prev => ({ ...prev, [name]: true }))
        setErrors(prev => ({ ...prev, [name]: validateField(name, value) }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        const newErrors = {
            email: validateField('email', formData.email),
            password: validateField('password', formData.password),
        }
        setTouched({ email: true, password: true })
        setErrors(newErrors)
        if (newErrors.email || newErrors.password) return

        setIsSubmitting(true)
        setServerError('')
        setIsSuccess(false)

        try {
            await onLogin({ email: formData.email.trim(), password: formData.password })
            setIsSuccess(true)
            setFormData(initialData)
            setTouched({})
        } catch (error) {
            const data = error.response?.data
            setServerError(
                (typeof data === 'string' ? data : data?.error || data?.message) ||
                error.message ||
                'Something went wrong. Please try again.'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <section className={styles.wrapper} aria-labelledby="login-heading">
            <div className={styles.card}>
                <header className={styles.header}>
                    <h1 id="login-heading" className={styles.title}>Welcome Back</h1>
                    <p className={styles.subtitle}>Sign in to continue shopping on ShopSphere</p>
                </header>

                {isSuccess && (
                    <div className={styles.successMessage} role="status">
                        <FiCheck className={styles.successIcon} size={20} aria-hidden="true" />
                        <span>Signed in successfully!</span>
                    </div>
                )}

                {serverError && (
                    <div className={styles.errorMessage} role="alert">
                        <FiAlertCircle className={styles.errorIcon} size={20} aria-hidden="true" />
                        <span>{serverError}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate className={styles.form}>
                    <div className={styles.fieldGroup}>
                        <label htmlFor="email" className={styles.label}>Email Address</label>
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
                                aria-invalid={!!(touched.email && errors.email)}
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
                        <label htmlFor="password" className={styles.label}>Password</label>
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
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                disabled={isSubmitting}
                                aria-invalid={!!(touched.password && errors.password)}
                                aria-describedby={touched.password && errors.password ? 'password-error' : undefined}
                            />
                            <button
                                type="button"
                                className={styles.toggleButton}
                                onClick={() => setShowPassword(prev => !prev)}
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
                    </div>

                    <button type="submit" className={styles.submitButton} disabled={isSubmitting} aria-busy={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <span className={styles.spinner} aria-hidden="true"></span>
                                Signing in...
                            </>
                        ) : (
                            <>
                                Sign In
                                <FiArrowRight size={18} aria-hidden="true" />
                            </>
                        )}
                    </button>
                </form>

                <footer className={styles.footer}>
                    <p>Don&apos;t have an account? <Link href="/user-register" className={styles.link}>Create one</Link></p>
                </footer>
            </div>
        </section>
    )
}