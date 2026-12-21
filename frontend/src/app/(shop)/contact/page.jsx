import Link from 'next/link';
import { FiArrowRight, FiMail } from 'react-icons/fi';
import styles from './contact.module.scss';

export const metadata = {
    title: 'Contact | ShopSphere',
};

export default function ContactPage() {
    return (
        <main className={`home-page-transition ${styles.page}`}>
            <section className={styles.card} aria-labelledby="contact-title">
                <span className={styles.icon}><FiMail aria-hidden="true" /></span>
                <p className={styles.eyebrow}>We’re here to help</p>
                <h1 id="contact-title">Contact ShopSphere</h1>
                <p className={styles.message}>
                    Support contact details aren’t configured yet. In the meantime, you can explore
                    products in the shop.
                </p>
                <Link className={styles.shopLink} href="/shop">
                    Browse the shop <FiArrowRight aria-hidden="true" />
                </Link>
            </section>
        </main>
    );
}
