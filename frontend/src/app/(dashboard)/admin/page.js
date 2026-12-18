import AdminHome from '@/components/admin/admin-home';
import RoleGate from '@/components/rolegate/role-gate';

export default function AdminDashboardPage() {
    return <RoleGate role="admin"><AdminHome /></RoleGate>;
}
