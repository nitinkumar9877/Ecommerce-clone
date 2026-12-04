"use client"
import React, { useEffect, useState, useRef, useCallback } from 'react'
import { getBanner } from '@/app/services/getApi/homepage.service.js'
import Image from 'next/image'
import Link from 'next/link'
import styles from './banner.module.css'

const Banner = () => {
  const [banners, setBanners] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isHovered, setIsHovered] = useState(false)
  
  const carouselRef = useRef(null)
  const progressRef = useRef(null)
  const autoplayRef = useRef(null)

  const AUTO_PLAY_INTERVAL = 5000

  // Fetch banners
  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const data = await getBanner()
        if (data.success && data.banner?.length > 0) {
          setBanners(data.banner)
        }
      } catch (error) {
        console.error('Error fetching banners:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchBanners()
  }, [])

  // Auto-play carousel
  useEffect(() => {
    if (banners.length <= 1) return

    const startAutoplay = () => {
      autoplayRef.current = setInterval(() => {
        if (!isHovered) {
          setCurrentIndex(prev => (prev + 1) % banners.length)
        }
      }, AUTO_PLAY_INTERVAL)
    }

    const resetProgress = () => {
      if (progressRef.current) {
        progressRef.current.style.transform = 'scaleX(0)'
        progressRef.current.offsetHeight // Force reflow
        progressRef.current.style.transform = 'scaleX(1)'
      }
    }

    startAutoplay()
    resetProgress()

    return () => {
      if (autoplayRef.current) clearInterval(autoplayRef.current)
    }
  }, [banners.length, currentIndex, isHovered])

  // Handle navigation
  const goToSlide = useCallback((index) => {
    setCurrentIndex(index)
  }, [])

  const goToPrev = useCallback(() => {
    setCurrentIndex(prev => (prev - 1 + banners.length) % banners.length)
  }, [banners.length])

  const goToNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % banners.length)
  }, [banners.length])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') goToPrev()
      if (e.key === 'ArrowRight') goToNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goToPrev, goToNext])

  // Touch/swipe support
  const touchStartRef = useRef(null)
  const touchEndRef = useRef(null)

  const handleTouchStart = (e) => {
    touchStartRef.current = e.touches[0].clientX
  }

  const handleTouchMove = (e) => {
    touchEndRef.current = e.touches[0].clientX
  }

  const handleTouchEnd = () => {
    if (touchStartRef.current === null || touchEndRef.current === null) return
    const diff = touchStartRef.current - touchEndRef.current
    if (Math.abs(diff) > 50) {
      if (diff > 0) goToNext()
      else goToPrev()
    }
    touchStartRef.current = null
    touchEndRef.current = null
  }

  if (isLoading) {
    return (
      <section className={styles.bannerSection} aria-label="Featured banners">
        <div className={styles.bannerSkeleton}>
          <div className={styles.skeletonImage} />
          <div className={styles.skeletonContent}>
            <div className={styles.skeletonBadge} />
            <div className={styles.skeletonTitle} />
            <div className={styles.skeletonDesc} />
            <div className={styles.skeletonCta} />
          </div>
        </div>
      </section>
    )
  }

  if (banners.length === 0) {
    return null
  }

  const currentBanner = banners[currentIndex]

  return (
    <section 
      className={styles.bannerSection} 
      aria-label="Featured banners"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className={styles.carousel} ref={carouselRef}>
        <div className={styles.carouselInner} style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
          {banners.map((banner, index) => (
            <div 
              key={banner._id || index} 
              className={`${styles.bannerSlide} ${index === currentIndex ? styles.active : ''}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`Banner ${index + 1} of ${banners.length}`}
            >
              {/* Background Image */}
              <div className={styles.bannerImageWrapper}>
                {banner.image?.url && (
                  <Image
                    src={banner.image.url}
                    alt={banner.title || `Banner ${index + 1}`}
                    fill
                    className={styles.bannerImage}
                    priority={index === 0}
                    sizes="100vw"
                    quality={90}
                    placeholder="blur"
                    blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
                  />
                )}
              </div>

              {/* Gradient Overlay */}
              <div className={styles.bannerOverlay} />

              {/* Progress Bar */}
              <div className={styles.progressBar} ref={progressRef} />

              {/* Content */}
              <div className={styles.bannerContent}>
                {banner.title && (
                  <span className={styles.categoryBadge}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                    Featured Collection
                  </span>
                )}

                <h1 className={styles.bannerTitle}>{banner.title}</h1>

                {banner.description && (
                  <p className={styles.bannerDescription}>{banner.description}</p>
                )}

                {banner.buttonText && banner.buttonLink && (
                  <Link 
                    href={banner.buttonLink} 
                    className={styles.bannerCta}
                    aria-label={banner.buttonText}
                  >
                    <span>{banner.buttonText}</span>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                      <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        {banners.length > 1 && (
          <>
            <button
              className={`${styles.carouselNav} ${styles.carouselNavPrev}`}
              onClick={goToPrev}
              aria-label="Previous banner"
              type="button"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              className={`${styles.carouselNav} ${styles.carouselNavNext}`}
              onClick={goToNext}
              aria-label="Next banner"
              type="button"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}

        {/* Pagination Dots */}
        {banners.length > 1 && (
          <div className={styles.carouselDots} role="tablist" aria-label="Banner navigation">
            {banners.map((_, index) => (
              <button
                key={index}
                className={`${styles.dot} ${index === currentIndex ? styles.active : ''}`}
                onClick={() => goToSlide(index)}
                role="tab"
                aria-selected={index === currentIndex}
                aria-label={`Go to banner ${index + 1}`}
                type="button"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Banner
