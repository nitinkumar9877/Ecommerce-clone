import BannerDisplay from '@/components/header/banner-display';
import HeaderDisplay from '@/components/header/header-display';
import ProductCatalog from '@/components/shop/product-catalog';

const Home = () => {
    return (
        <>
            <HeaderDisplay />
            <BannerDisplay />
            <ProductCatalog />
        </>
    );
}

export default Home;