"use client"
import styles from '../../../components/styles/user-register.module.scss';
import AuthLeftDesign from '../../../components/auth/auth-left-design.module.jsx';
import LoginForm from '@/components/auth/login-form';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';

export default function LoginAccount() {
    const { login } = useAuth();
    const router = useRouter();
    const handleLogin = async (formData) => {
        const user = await login(formData);
        if (!user) {
            throw new Error('Login could not be completed. Please try again.');
        }

        if (user.role === 'admin') {
            router.replace('/admin');
            return;
        }
        if (user.role === 'seller') {
            router.replace('/me-seller');
            return;
        }

        const next = new URLSearchParams(window.location.search).get('next');
        const safeNext = next?.startsWith('/') && !next.startsWith('//')
            ? next.split(/[?#]/)[0]
            : '';
        const isProtectedOrAuthPage = ['/admin', '/me-seller', '/header', '/login', '/user-register', '/seller-register', '/forget-password'].some((path) => (
            safeNext === path || safeNext.startsWith(`${path}/`)
        ));
        const isSellerPage = safeNext === '/seller' || safeNext.startsWith('/seller/');
        router.replace(safeNext && !isProtectedOrAuthPage && !isSellerPage ? next : '/customer');
    };
    return (
        <div className={styles['wrapper']}>
            <AuthLeftDesign />
            <LoginForm onLogin={handleLogin} />
        </div>
    )
}