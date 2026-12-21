import HeaderDisplay from '@/components/header/header-display';

export default function ShopLayout({ children }) {
    return (
        <>
            <HeaderDisplay />
            {children}
        </>
    );
}