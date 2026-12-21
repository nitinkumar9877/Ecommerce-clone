import BannerDisplay from '@/components/header/banner-display';
import HeaderDisplay from '@/components/header/header-display';
import ProductCatalog from '@/components/shop/product-catalog';

const Home = () => {
    return (
        <div className="home-page-transition">
            <HeaderDisplay />
            <BannerDisplay />
            <ProductCatalog />
        </div>
    );
}

export default Home;