import RoleGate from '@/components/admin/role-gate';
import ProductCreateForm from '@/components/seller/product-create-form';

export default function SellerProductCreatePage() {
    return <RoleGate role="seller"><ProductCreateForm /></RoleGate>;
}
