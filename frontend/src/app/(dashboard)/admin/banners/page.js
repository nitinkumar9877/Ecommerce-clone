
import BannerManager from '@/components/admin/banner/banner-maneger';
import RoleGate from '@/components/rolegate/role-gate';

export default function BannerDashboardPage() {
    return (
        <RoleGate role="admin">
            <BannerManager />
        </RoleGate>
    );
}
