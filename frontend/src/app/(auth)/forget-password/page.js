"use client"
import Link from 'next/link';
import formStyles from '../../../components/styles/register-form.module.scss';

export default function ForgetPasswordPage() {
    return (
        <div className={formStyles.wrapper}>
            <section className={formStyles.card}>
                <h1 className={formStyles.title}>Password recovery is not available</h1>
                <p className={formStyles.subtitle}>
                    Forgot-password recovery is not available yet. The backend supports
                    password changes for authenticated users, but this frontend does not
                    include a password-change screen.
                </p>
                <p className={formStyles.footer}>
                    <Link href="/login" className={formStyles.link}>Return to sign in</Link>
                </p>
            </section>
        </div>
    )
}