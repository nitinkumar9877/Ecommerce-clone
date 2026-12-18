import React from 'react'
import RoleGate from '@/components/rolegate/role-gate';
const AllProducts = () => {
    return (
        <div>
            <RoleGate role="seller">
                <h1>All Products</h1>
            </RoleGate>
        </div>
    )
}

export default AllProducts
