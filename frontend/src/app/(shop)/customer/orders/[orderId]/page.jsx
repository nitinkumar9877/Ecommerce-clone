import { Suspense } from 'react';
import RoleGate from '@/components/rolegate/role-gate';
import OrderDetail from '@/components/orders/order-detail';

async function CustomerOrderDetailContent({ params }) {
    const { orderId } = await params;
    return <RoleGate role="customer"><OrderDetail orderId={orderId} role="customer" /></RoleGate>;
}

export default function CustomerOrderDetailPage({ params }) {
    return (
        <Suspense fallback={<main aria-busy="true">Loading order details…</main>}>
            <CustomerOrderDetailContent params={params} />
        </Suspense>
    );
}
