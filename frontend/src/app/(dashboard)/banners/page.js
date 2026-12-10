'use client';

import BannerManager from '@/components/admin/banner/banner-maneger';
import { useEffect } from 'react';
import { authAPIs } from '@/services/auth.services';
import { useRouter } from 'next/navigation';

export default function BannerDashboardPage() {
    const router = useRouter();
    useEffect(() => {
        const checkAuth = async () => {
            await authAPIs.refreshToken()
        }
        checkAuth().catch((error) => {
            console.error('Error refreshing token:', error);
            router.push('/login');
        });
    }, [router]);
    return <BannerManager />;
}
