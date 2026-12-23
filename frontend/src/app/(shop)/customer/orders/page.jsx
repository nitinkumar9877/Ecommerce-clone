import RoleGate from '@/components/rolegate/role-gate';
import OrderCenter from '@/components/orders/order-center';

export default function CustomerOrdersPage() {
    return <RoleGate role="customer"><OrderCenter role="customer" /></RoleGate>;
}
