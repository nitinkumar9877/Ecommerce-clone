import HeaderManager from '@/components/admin/header/header-manager';
import RoleGate from '@/components/admin/role-gate';

export default function HeaderDashboardPage() {
    return (
        <RoleGate role="admin">
            <HeaderManager />
        </RoleGate>
    );
}