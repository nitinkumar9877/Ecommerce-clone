import ProductCatalog from '@/components/shop/product-catalog';

export const metadata = {
    title: 'Shop all products | ShopSphere',
};

export default function ShopPage() {
    return (
        <main className="home-page-transition">
            <ProductCatalog />
        </main>
    );
}
