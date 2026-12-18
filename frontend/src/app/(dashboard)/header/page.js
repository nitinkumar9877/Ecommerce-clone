import HeaderManager from '@/components/admin/header/header-manager';
import RoleGate from '@/components/rolegate/role-gate';

export default function HeaderDashboardPage() {
    return (
        <RoleGate role="admin">
            <HeaderManager />
        </RoleGate>
    );
}