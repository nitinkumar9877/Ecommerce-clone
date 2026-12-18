"use client"
import Link from 'next/link';
import formStyles from '../../../components/styles/register-form.module.scss';
import ForgetPasswordFrom from "../../../components/auth/forget-password-form.jsx";
import AuthLeftDesign from "../../../components/auth/auth-left-design.module.jsx";
export default function ForgetPasswordPage() {
    return (
        <div className={formStyles.wrapper}>
            <AuthLeftDesign />
            <ForgetPasswordFrom />
        </div>
    )
}