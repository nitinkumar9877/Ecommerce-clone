'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiStar } from 'react-icons/fi';
import { bannerAPIs } from '@/services/banner.services';
import styles from '../styles/banner-display.module.scss';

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

    if (!banners || banners.length === 0) {
        return null;
    }

    const activeBanner = banners[activeIndex] || banners[0];
    const showPrevious = () => {
        setActiveIndex((current) => (current - 1 + banners.length) % banners.length);
    };
    const showNext = () => {
        setActiveIndex((current) => (current + 1) % banners.length);
    };

    return (
        <section className={styles.bannerSection} aria-label="Featured banners">
            <div className={styles.bannerFrame} aria-live="polite">
                <div className={styles.bannerSlide} key={activeBanner._id || activeIndex}>
                    {activeBanner.image?.url && (
                        <img className={styles.bannerImage} src={activeBanner.image.url} alt="" />
                    )}
                    <div className={styles.imageShade} />
                    <div className={styles.bannerContent}>
                        <p className={styles.eyebrow}>
                            <FiStar aria-hidden="true" />
                            Featured for you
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
                    {banners.length > 1 && (
                        <div className={styles.slideCount} aria-label={`Banner ${activeIndex + 1} of ${banners.length}`}>
                            <span>{String(activeIndex + 1).padStart(2, '0')}</span>
                            <span className={styles.countDivider}>/</span>
                            {String(banners.length).padStart(2, '0')}
                        </div>
                    )}
                </div>

                {banners.length > 1 && (
                    <div className={styles.carouselControls}>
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
