import { Suspense } from 'react';
import RoleGate from '@/components/rolegate/role-gate';
import ProductEditForm from '@/components/seller/product-edit-form';

async function EditProductContent({ params }) {
    const { id } = await params;
    return (
        <RoleGate role="seller">
            <ProductEditForm productId={id} />
        </RoleGate>
    );
}

export default function EditProductPage({ params }) {
    return (
        <Suspense fallback={<main aria-busy="true">Loading product editor...</main>}>
            <EditProductContent params={params} />
        </Suspense>
    );
}
