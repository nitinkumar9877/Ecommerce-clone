import { Suspense } from 'react';
import SellerPublicProfile from '@/components/seller/seller-public-profile';

async function SellerProfileContent({ params }) {
    const { id } = await params;
    return <SellerPublicProfile sellerId={id} />;
}

export default function SellerProfilePage({ params }) {
    return (
        <Suspense fallback={<main aria-busy="true">Loading seller profile...</main>}>
            <SellerProfileContent params={params} />
        </Suspense>
    );
}
