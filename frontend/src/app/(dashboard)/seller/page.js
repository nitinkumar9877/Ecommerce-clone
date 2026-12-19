import RoleGate from '@/components/rolegate/role-gate';
import SellerDashboard from '@/components/seller/seller-dashboard';

export default function SellerDashboardPage() {
    return (
        <RoleGate role="seller">
            <SellerDashboard />
        </RoleGate>
    );
}