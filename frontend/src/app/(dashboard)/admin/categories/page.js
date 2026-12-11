import CategoryManager from '@/components/admin/category-manager';
import RoleGate from '@/components/admin/role-gate';

export default function AdminCategoriesPage() {
    return <RoleGate role="admin"><CategoryManager /></RoleGate>;
}
