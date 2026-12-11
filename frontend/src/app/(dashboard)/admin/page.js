import AdminHome from '@/components/admin/admin-home';
import RoleGate from '@/components/admin/role-gate';

export default function AdminDashboardPage() {
    return <RoleGate role="admin"><AdminHome /></RoleGate>;
}
