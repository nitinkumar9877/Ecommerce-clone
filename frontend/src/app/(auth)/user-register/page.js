"use client"
import styles from '../../../components/styles/user-register.module.scss'
import AuthLeftDesign from '../../../components/auth/auth-left-design.module.jsx'
import RegisterForm from '../../../components/auth/register-form.jsx'
import { authAPIs } from '../../../services/auth.services.js'
export default function UserRegister() {
    const handleCustomerRegister = async (formData) => {
        await authAPIs.register(formData);
    };
    return (
        <div className={styles['wrapper']}>
            <AuthLeftDesign />
            <RegisterForm onRegister={handleCustomerRegister} />;
        </div>
    )
}