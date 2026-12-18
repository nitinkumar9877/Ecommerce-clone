import Link from 'next/link';
import {
  FiAlertCircle,
  FiArrowRight,
  FiBox,
  FiCalendar,
  FiCheckCircle,
  FiDollarSign,
  FiMail,
  FiMapPin,
  FiPhone,
  FiPlus,
  FiShoppingBag,
  FiStar,
  FiUser,
} from 'react-icons/fi';
import styles from '@/components/styles/seller/sellerProfile.module.scss';
import { useEffect, useState } from 'react';
import { authAPIs } from '@/services/auth.services';
const profileDetails = [
  { icon: FiMail, label: 'Email address', value: 'maya.johnson@example.com' },
  { icon: FiPhone, label: 'Phone number', value: '+1 (555) 019-2048' },
  { icon: FiMapPin, label: 'Store location', value: 'Austin, Texas' },
  { icon: FiCalendar, label: 'Seller since', value: 'March 2023' },
];

const profileChecklist = [
  { label: 'Personal information', complete: true },
  { label: 'Store details and contact info', complete: true },
  { label: 'Payout details', complete: false },
];

const SellerDashboard = () => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Fetch user data when the component mounts
    const fetchUserData = async () => {
      try {
        const userData = await authAPIs.getUser();
        setUser(userData.data);
        console.log('User Data:', userData.data);
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, []);

  return (

    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.pageHeading}>
          <div>
            <p className={styles.eyebrow}>Seller workspace</p>
            <h1 className={styles.pageTitle}>Welcome back, Maya</h1>
            <p className={styles.headingCopy}>Here’s a snapshot of your store and seller profile.</p>
          </div>
          <span className={styles.demoLabel}>Sample profile data</span>
        </header>

        <section className={styles.statsGrid} aria-label="Store performance">
          <article className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.productsIcon}`}><FiBox aria-hidden="true" /></div>
            <div>
              <p className={styles.statLabel}>Total products</p>
              <p className={styles.statValue}>28</p>
              <p className={styles.statNote}>24 active in your store</p>
            </div>
          </article>
          <article className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.salesIcon}`}><FiDollarSign aria-hidden="true" /></div>
            <div>
              <p className={styles.statLabel}>Total sales</p>
              <p className={styles.statValue}>$18,420</p>
              <p className={styles.statNote}>Across 142 orders</p>
            </div>
          </article>
          <article className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.ratingIcon}`}><FiStar aria-hidden="true" /></div>
            <div>
              <p className={styles.statLabel}>Store rating</p>
              <p className={styles.statValue}>4.9 <span className={styles.ratingOutOf}>/ 5</span></p>
              <p className={styles.statNote}>From 86 customer reviews</p>
            </div>
          </article>
        </section>

        <div className={styles.contentGrid}>
          <section className={styles.profileCard} aria-labelledby="profile-title">
            <div className={styles.profileTop}>
              <div className={styles.avatar} aria-hidden="true">MJ</div>
              <div className={styles.profileHeading}>
                <p className={styles.eyebrow}>Seller profile</p>
                <h2 id="profile-title">Maya Johnson</h2>
                <p className={styles.storeName}><FiShoppingBag aria-hidden="true" /> Bloom &amp; Co.</p>
              </div>
              <span className={styles.approvedBadge}><FiCheckCircle aria-hidden="true" /> Approved seller</span>
            </div>

            <p className={styles.storeDescription}>
              Thoughtful home goods and everyday pieces, made to bring a little more joy to your space.
            </p>

            <div className={styles.detailsGrid}>
              {profileDetails.map(({ icon: Icon, label, value }) => (
                <div className={styles.detailItem} key={label}>
                  <span className={styles.detailIcon}><Icon aria-hidden="true" /></span>
                  <div>
                    <p className={styles.detailLabel}>{label}</p>
                    <p className={styles.detailValue}>{value}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.profileActions}>
              <Link className={styles.primaryButton} href="/seller/products">
                View products <FiArrowRight aria-hidden="true" />
              </Link>
              <Link className={styles.secondaryButton} href="/seller/products/new">
                <FiPlus aria-hidden="true" /> Add a product
              </Link>
            </div>
          </section>

          <aside className={styles.completionCard} aria-labelledby="completion-title">
            <div className={styles.completionHeading}>
              <div className={styles.completionIcon}><FiUser aria-hidden="true" /></div>
              <div>
                <p className={styles.eyebrow}>Profile setup</p>
                <h2 id="completion-title">Complete your profile</h2>
              </div>
            </div>
            <p className={styles.completionCopy}>
              Keep your seller details up to date so customers can trust your store and you can receive payouts.
            </p>

            <div className={styles.progressRow}>
              <span>Profile completion</span>
              <strong>67%</strong>
            </div>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-label="Profile completion"
              aria-valuenow="67"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span />
            </div>

            <ul className={styles.checklist}>
              {profileChecklist.map(({ label, complete }) => (
                <li key={label}>
                  {complete
                    ? <FiCheckCircle className={styles.completeIcon} aria-hidden="true" />
                    : <FiAlertCircle className={styles.pendingIcon} aria-hidden="true" />}
                  <span>{label}</span>
                  <strong className={complete ? styles.completeStatus : styles.pendingStatus}>
                    {complete ? 'Done' : 'Needed'}
                  </strong>
                </li>
              ))}
            </ul>

            <div className={styles.payoutNote}>
              <FiAlertCircle aria-hidden="true" />
              <p>Add payout details to receive payments for your sales.</p>
            </div>
          </aside>
        </div>

        <section className={styles.storeCallout}>
          <div className={styles.calloutIcon}><FiShoppingBag aria-hidden="true" /></div>
          <div className={styles.calloutCopy}>
            <h2>Your store is ready to grow</h2>
            <p>Keep your listings fresh and make it easy for customers to find their next favorite.</p>
          </div>
          <Link href="/seller/products" className={styles.calloutLink}>
            Manage your catalog <FiArrowRight aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  )
};

export default SellerDashboard;
