"use client"
import { useRouter } from 'next/navigation';
import styles from '../../../components/styles/user-register.module.scss'
import AuthLeftDesign from '../../../components/auth/auth-left-design.module.jsx'
import RegisterForm from '../../../components/auth/register-form.jsx'
import { authAPIs } from '../../../services/auth.services.js'
import { useAuth } from '@/context/auth-context';

export default function SellerRegister() {
    const { setSession } = useAuth();
    const router = useRouter();

    const handleSellerRegister = async (formData) => {
        const response = await authAPIs.registerSeller(formData);
        if (response?.success === false || !response?.accessToken || !response?.user) {
            throw new Error(response?.message || 'Registration did not return a valid session.');
        }
        setSession(response.accessToken, response.user);
        router.replace('/');
    };
    return (
        <div className={styles.wrapper}>
            <AuthLeftDesign />
            <RegisterForm onRegister={handleSellerRegister} />
        </div>
    )
}