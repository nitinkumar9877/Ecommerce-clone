"use client"
import styles from '../../../components/styles/user-register.module.scss';
import AuthLeftDesign from '../../../components/auth/auth-left-design.module.jsx';
import { authAPIs } from '../../../services/auth.services.js';
import LoginForm from '@/components/auth/login-form';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
export default function LoginAccount() {
    const routes = useRouter();
    // useEffect(()=>{
    //     const response = isLoggin();
    // },[routes])
    const handleLogin = async (formData) => {
        await authAPIs.login(formData);
    };
    return (
        <div className={styles['wrapper']}>
            <AuthLeftDesign />
            <LoginForm onLogin={handleLogin} />;
        </div>
    )
}