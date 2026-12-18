'use client';

import { useState } from 'react';
import { authAPIs } from '../../services/auth.services';
import styles from "@/components/styles/register-form.module.scss";
import Link from 'next/link';
import { FiAlertCircle, FiArrowRight, FiKey, FiLock, FiMail } from 'react-icons/fi';

const ForgetPasswordFrom = () => {
    const [step, setStep] = useState(1);
    const [resetRequestId, setResetRequestId] = useState(null);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    // STEP 1: SEND OTP
    const handleSendOtp = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            setError('');
            const response = await authAPIs.sendOtp(email);

            if (!response.success) {
                setError(response.message);
                return;
            }

            setResetRequestId(response.requestId);
            setStep(2);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Unable to send OTP'
            );
        } finally {
            setLoading(false);
        }
    };

    // STEP 2: VERIFY OTP
    const handleVerifyOtp = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            setError('');

            const response = await authAPIs.verifyOtp({
                resetRequestId,
                otp
            });

            if (!response.success) {
                setError(response.message);
                return;
            }

            setStep(3);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'OTP verification failed'
            );
        } finally {
            setLoading(false);
        }
    };

    // STEP 3: GENERATE NEW PASSWORD
    const handleGeneratePassword = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        try {
            setLoading(true);
            setError('');

            const response =
                await authAPIs.generateNewPassword({
                    resetRequestId,
                    newPassword
                });

            if (!response.success) {
                setError(response.message);
                return;
            }

            setResetRequestId(null);
            setOtp('');
            setNewPassword('');
            setConfirmPassword('');
            setStep(1);

            alert('Password reset successful!');

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Unable to reset password'
            );
        } finally {
            setLoading(false);
        }
    };

    const stepContent = {
        1: {
            title: 'Forgot Password',
            subtitle: 'Enter the email address linked to your account and we’ll send you a verification code.'
        },
        2: {
            title: 'Verify your email',
            subtitle: 'Enter the 6-digit verification code to continue resetting your password.'
        },
        3: {
            title: 'Create a new password',
            subtitle: 'Choose a new password to secure your ShopSphere account.'
        }
    }[step];

    return (
        <section className={styles.wrapper} aria-labelledby="forgot-password-heading">
            <div className={styles.card}>
                <header className={styles.header}>
                    <h1 id="forgot-password-heading" className={styles.title}>{stepContent.title}</h1>
                    <p className={styles.subtitle}>{stepContent.subtitle}</p>
                </header>

                {error && (
                    <div className={styles.errorMessage} role="alert">
                        <FiAlertCircle className={styles.errorIcon} size={20} aria-hidden="true" />
                        <span>{error}</span>
                    </div>
                )}

                {step === 1 && (
                    <form onSubmit={handleSendOtp} className={styles.form}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="reset-email" className={styles.label}>Email Address</label>
                            <div className={styles.inputWrapper}>
                                <FiMail className={styles.inputIcon} size={18} aria-hidden="true" />
                                <input
                                    id="reset-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={styles.input}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <button type="submit" className={styles.submitButton} disabled={loading} aria-busy={loading}>
                            {loading ? (
                                <>
                                    <span className={styles.spinner} aria-hidden="true" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    Send verification code
                                    <FiArrowRight size={18} aria-hidden="true" />
                                </>
                            )}
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleVerifyOtp} className={styles.form}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="reset-otp" className={styles.label}>Verification Code</label>
                            <div className={styles.inputWrapper}>
                                <FiKey className={styles.inputIcon} size={18} aria-hidden="true" />
                                <input
                                    id="reset-otp"
                                    type="text"
                                    value={otp}
                                    onChange={(e) =>
                                        setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    className={styles.input}
                                    placeholder="Enter 6-digit code"
                                    autoComplete="one-time-code"
                                    inputMode="numeric"
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <button type="submit" className={styles.submitButton} disabled={loading} aria-busy={loading}>
                            {loading ? (
                                <>
                                    <span className={styles.spinner} aria-hidden="true" />
                                    Verifying...
                                </>
                            ) : (
                                <>
                                    Verify code
                                    <FiArrowRight size={18} aria-hidden="true" />
                                </>
                            )}
                        </button>
                    </form>
                )}

                {step === 3 && (
                    <form onSubmit={handleGeneratePassword} className={styles.form}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="new-password" className={styles.label}>New Password</label>
                            <div className={styles.inputWrapper}>
                                <FiLock className={styles.inputIcon} size={18} aria-hidden="true" />
                                <input
                                    id="new-password"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className={styles.input}
                                    placeholder="Enter your new password"
                                    autoComplete="new-password"
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="confirm-password" className={styles.label}>Confirm New Password</label>
                            <div className={styles.inputWrapper}>
                                <FiLock className={styles.inputIcon} size={18} aria-hidden="true" />
                                <input
                                    id="confirm-password"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className={styles.input}
                                    placeholder="Re-enter your new password"
                                    autoComplete="new-password"
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <button type="submit" className={styles.submitButton} disabled={loading} aria-busy={loading}>
                            {loading ? (
                                <>
                                    <span className={styles.spinner} aria-hidden="true" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    Reset password
                                    <FiArrowRight size={18} aria-hidden="true" />
                                </>
                            )}
                        </button>
                    </form>
                )}

                <footer className={styles.footer}>
                    <p>Remembered your password? <Link href="/login" className={styles.link}>Sign in</Link></p>
                </footer>
            </div>
        </section>
    );
};

export default ForgetPasswordFrom;
