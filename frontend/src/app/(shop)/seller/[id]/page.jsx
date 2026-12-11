import SellerPublicProfile from '@/components/seller/seller-public-profile';

export default async function SellerProfilePage({ params }) {
    const { id } = await params;
    return <SellerPublicProfile sellerId={id} />;
}
