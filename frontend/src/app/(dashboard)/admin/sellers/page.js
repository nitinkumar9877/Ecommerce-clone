import RoleGate from '@/components/rolegate/role-gate';
import SellerManager from '@/components/admin/sellers/seller-manager';

export default function AdminSellersPage() {
    return <RoleGate role="admin"><SellerManager /></RoleGate>;
}
