
import BannerManager from '@/components/admin/banner/banner-maneger';
import RoleGate from '@/components/admin/role-gate';

export default function BannerDashboardPage() {
    return (
        <RoleGate role="admin">
            <BannerManager />
        </RoleGate>
    );
}
