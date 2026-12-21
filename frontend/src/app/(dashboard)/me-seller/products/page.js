import React from 'react'
import RoleGate from '@/components/rolegate/role-gate';
import SellerProductList from '@/components/seller/seller-product-list';
const AllProducts = () => {
    return (
        <div>
            <RoleGate role="seller">
                <SellerProductList />
            </RoleGate>
        </div>
    )
}

export default AllProducts
