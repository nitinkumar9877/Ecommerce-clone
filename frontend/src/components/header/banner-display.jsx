'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiStar } from 'react-icons/fi';
import { bannerAPIs } from '@/services/banner.services';
import styles from '../styles/banner-display.module.scss';

const defaultBanner = {
    title: 'Good things, beautifully found.',
    description: 'Thoughtful finds for the way you live. Explore a considered collection of everyday favorites.',
    image: {
        url: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=2400&q=88',
    },
    buttonLink: '/shop',
    buttonText: 'Explore the collection',
};

const BannerDisplay = () => {
    const [banners, setBanners] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        let active = true;
        bannerAPIs.get()
            .then((result) => {
                if (active) {
                    setBanners(result.banners || result.data || []);
                }
            })
            .catch(() => {
                if (active) {
                    setBanners([]);
                }
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (banners.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return undefined;
        }
        const timer = window.setTimeout(() => {
            setActiveIndex((current) => (current + 1) % banners.length);
        }, 5000);
        return () => window.clearTimeout(timer);
    }, [activeIndex, banners.length]);

    const activeBanner = banners[activeIndex] || defaultBanner;
    const showPrevious = () => {
        setActiveIndex((current) => (current - 1 + banners.length) % banners.length);
    };
    const showNext = () => {
        setActiveIndex((current) => (current + 1) % banners.length);
    };

    return (
        <section className={styles.bannerSection} aria-label={banners.length ? 'Featured banners' : 'ShopSphere collection'}>
            <div className={styles.bannerFrame} aria-live="polite">
                <div className={styles.bannerSlide} key={activeBanner._id || activeIndex}>
                    {activeBanner.image?.url && (
                        <img className={styles.bannerImage} src={activeBanner.image.url} alt="" />
                    )}
                    <div className={styles.imageShade} />
                    <div className={styles.bannerContent}>
                        <p className={styles.eyebrow}>
                            <FiStar aria-hidden="true" />
                            {banners.length ? 'Featured for you' : 'The considered collection'}
                        </p>
                        <h1>{activeBanner.title}</h1>
                        {activeBanner.description && <p className={styles.description}>{activeBanner.description}</p>}
                        {activeBanner.buttonLink && (
                            <Link className={styles.callToAction} href={activeBanner.buttonLink}>
                                {activeBanner.buttonText || 'Shop Now'}
                                <FiArrowRight aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                    <a className={styles.scrollCue} href="#products-heading">
                        <span className={styles.scrollLine} />
                        Scroll to discover
                    </a>
                </div>

                {banners.length > 1 && (
                    <div className={styles.carouselControls}>
                        <div className={styles.slideCount} aria-label={`Banner ${activeIndex + 1} of ${banners.length}`}>
                            <span>{String(activeIndex + 1).padStart(2, '0')}</span>
                            <span className={styles.countDivider}>/</span>
                            {String(banners.length).padStart(2, '0')}
                        </div>
                        <div className={styles.dots} aria-label="Choose a banner">
                            {banners.map((banner, index) => (
                                <button
                                    className={index === activeIndex ? styles.activeDot : styles.dot}
                                    key={banner._id || index}
                                    type="button"
                                    aria-label={`Show banner ${index + 1}: ${banner.title}`}
                                    aria-current={index === activeIndex ? 'true' : undefined}
                                    onClick={() => setActiveIndex(index)}
                                />
                            ))}
                        </div>
                        <div className={styles.arrowControls}>
                            <button type="button" onClick={showPrevious} aria-label="Previous banner">
                                <FiChevronLeft aria-hidden="true" />
                            </button>
                            <button type="button" onClick={showNext} aria-label="Next banner">
                                <FiChevronRight aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
};

export default BannerDisplay;
