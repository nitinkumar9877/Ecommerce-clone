'use client';

import { useParams } from 'next/navigation';
import BannerEditor from '@/components/admin/banner/banner-editor';
import { useEffect } from 'react';
import { authAPIs } from '@/services/auth.services';
import { useRouter } from 'next/navigation';
export default function EditBannerPage() {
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
    const params = useParams();
    return <BannerEditor bannerId={params.id} />;
}
