import styles from '../styles/auth-left-design.module.scss'
import { FiShoppingBag, FiHeart, FiTruck, FiShield, FiStar } from 'react-icons/fi'

const features = [
    { icon: FiShoppingBag, title: 'Wide Selection', desc: 'Thousands of products across all categories' },
    { icon: FiHeart, title: 'Curated Collections', desc: 'Hand-picked items for every style and need' },
    { icon: FiTruck, title: 'Fast Delivery', desc: 'Free shipping on orders over $50' },
    { icon: FiShield, title: 'Secure Payments', desc: '100% secure checkout with encryption' },
    { icon: FiStar, title: 'Quality Guaranteed', desc: 'Premium products with easy returns' },
]

export default function AuthLeftDesign() {
    return (
        <section className={styles.wrapper} aria-label="Brand features">
            <div className={styles.content}>
                <div className={styles.brand}>
                    <FiShoppingBag className={styles.brandIcon} size={48} aria-hidden="true" />
                    <span className={styles.brandName}>Shop<span className={styles.brandHighlight}>Sphere</span></span>
                </div>
                <h1 className={styles.headline}>Create your account and start shopping</h1>
                <p className={styles.subtext}>Join thousands of happy customers enjoying exclusive deals and seamless shopping experience.</p>

                <ul className={styles.featuresList} role="list">
                    {features.map((feature, index) => (
                        <li key={index} className={styles.featureItem}>
                            <div className={styles.featureIcon} aria-hidden="true">
                                <feature.icon size={24} />
                            </div>
                            <div className={styles.featureText}>
                                <strong className={styles.featureTitle}>{feature.title}</strong>
                                <span className={styles.featureDesc}>{feature.desc}</span>
                            </div>
                        </li>
                    ))}
                </ul>

                <div className={styles.trustBadges} role="img" aria-label="Trust indicators">
                    <span>★★★★★ 4.9/5 from 12,000+ reviews</span>
                    <span>🔒 256-bit SSL Encryption</span>
                    <span>📦 30-day Easy Returns</span>
                </div>
            </div>

            <div className={styles.decorativeShapes} aria-hidden="true">
                <div className={styles.shape} style={{ '--i': 0 }} />
                <div className={styles.shape} style={{ '--i': 1 }} />
                <div className={styles.shape} style={{ '--i': 2 }} />
                <div className={styles.shape} style={{ '--i': 3 }} />
            </div>
        </section>
    )
}
