import SellerWorkspace from '@/components/seller/seller-workspace';
import { SellerProvider } from '@/context/seller-context';

export default function SellerLayout({ children }) {
    return (
        <SellerProvider>
            <SellerWorkspace>{children}</SellerWorkspace>
        </SellerProvider>
    );
}
