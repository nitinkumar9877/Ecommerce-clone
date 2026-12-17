import LoginForm from '@/features/auth/components/auth.component'
import React from 'react'
import { useAuth } from '@/context/auth-context.js'
const { login } = useAuth();

const LoginPage = () => {
    const handleLogin = async (formData) => {
        try {
            await login(formData);
        } catch (error) {
            throw new Error('Login could not be completed. Please try again.');
        }
    };
    return (
        <div>
            <LoginForm onLogin={handleLogin} />
        </div>
    )
}

export default LoginPage
