"use client";
import React from 'react'
import RoleGate from '@/components/rolegate/role-gate';
import SellerDashboard from '@/components/seller/sellerDashboad.jsx';
const SellerProfile = () => {
  return (
    <div>
     <RoleGate role="seller">
        <SellerDashboard/>
      </RoleGate>
    </div>
  )
}

export default SellerProfile