"use client"
import styles from '../../../components/styles/user-register.module.scss';
import AuthLeftDesign from '../../../components/auth/auth-left-design.module.jsx';
import { authAPIs } from '../../../services/auth.services.js';
import LoginForm from '@/components/auth/login-form';
export default function LoginAccount() {
    const handleLogin = async (formData) => {
        await authAPIs.login(formData);
    };
    return (
        <div className={styles['wrapper']}>
            <h1>This is not completed i have just designed the basic layout</h1>
            <AuthLeftDesign />
            <LoginForm onLogin={handleLogin} />;
        </div>
    )
}