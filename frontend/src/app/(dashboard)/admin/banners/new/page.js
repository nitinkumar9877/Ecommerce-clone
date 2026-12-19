'use client';
import { useParams } from 'next/navigation';
import BannerEditor from '@/components/admin/banner/banner-editor';
import RoleGate from '@/components/rolegate/role-gate';

export default function EditBannerPage() {
    const params = useParams();
    return (
        <RoleGate role="admin">
            <BannerEditor bannerId={params.id} />
        </RoleGate>
    );
}
