import CategoryManager from '@/components/admin/category/category-manager';
import RoleGate from '@/components/rolegate/role-gate';

export default function AdminCategoriesPage() {
    return <RoleGate role="admin"><CategoryManager /></RoleGate>;
}
