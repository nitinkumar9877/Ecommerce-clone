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
        router.replace('/');
    };
    return (
        <div className={styles['wrapper']}>
            <AuthLeftDesign />
            <LoginForm onLogin={handleLogin} />
        </div>
    )
}