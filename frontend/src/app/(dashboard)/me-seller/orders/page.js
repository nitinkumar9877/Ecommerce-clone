import RoleGate from '@/components/rolegate/role-gate';
import OrderCenter from '@/components/orders/order-center';

export default function SellerOrdersPage() {
    return <RoleGate role="seller"><OrderCenter role="seller" /></RoleGate>;
}
