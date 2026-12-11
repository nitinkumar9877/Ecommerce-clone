import RoleGate from '@/components/admin/role-gate';
import SellerManager from '@/components/admin/seller-manager';

export default function AdminSellersPage() {
    return <RoleGate role="admin"><SellerManager /></RoleGate>;
}
