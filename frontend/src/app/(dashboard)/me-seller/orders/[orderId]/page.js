import { Suspense } from 'react';
import RoleGate from '@/components/rolegate/role-gate';
import OrderDetail from '@/components/orders/order-detail';

async function SellerOrderDetailContent({ params }) {
    const { orderId } = await params;
    return <RoleGate role="seller"><OrderDetail orderId={orderId} role="seller" /></RoleGate>;
}

export default function SellerOrderDetailPage({ params }) {
    return (
        <Suspense fallback={<main aria-busy="true">Loading order details…</main>}>
            <SellerOrderDetailContent params={params} />
        </Suspense>
    );
}
