"use client"
import styles from '../../../components/styles/user-register.module.scss'
import AuthLeftDesign from '../../../components/auth/auth-left-design.module.jsx'
import RegisterForm from '../../../components/auth/register-form.jsx'
import { authAPIs } from '../../../services/auth.services.js'
export default function sellerRegister() {
    const handleSellerRegister = async (formData) => {
        await authAPIs.registerSeller(formData);
    };
    return (
        <div className={styles.wrapper}>
            <AuthLeftDesign />
            <RegisterForm onRegister={handleSellerRegister} />;
        </div>
    )
}