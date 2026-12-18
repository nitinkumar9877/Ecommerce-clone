import { Suspense } from 'react';
import BannerEditor from '@/components/admin/banner/banner-editor';
import RoleGate from '@/components/rolegate/role-gate';

async function EditBannerContent({ params }) {
    const { id } = await params;
    return (
        <RoleGate role="admin">
            <BannerEditor bannerId={id} />
        </RoleGate>
    );
}

export default function EditBannerPage({ params }) {
    return (
        <Suspense fallback={<main aria-busy="true">Loading banner editor...</main>}>
            <EditBannerContent params={params} />
        </Suspense>
    );
}
