"use client";
import styles from "../stylesheets/header.module.scss";
import { getHeader } from "@/app/services/getApi/headerAndFooter";
import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";

const Header = () => {
  const [header, setHeader] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSignupOpen, setIsSignupOpen] = useState(false);
  const signupRef = useRef(null);

  useEffect(() => {
    const getData = async () => {
      try {
        const data = await getHeader();

        if (data.success) {
          setHeader(data.header);
        } else {
          console.error(data.message);
        }
      } catch (error) {
        console.error("Error fetching header:", error);
      }
    };
    getData();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (signupRef.current && !signupRef.current.contains(event.target)) {
        setIsSignupOpen(false);
      }
    };

    if (isSignupOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSignupOpen]);

  // Handle nav link click - close mobile menu
  const handleNavClick = () => {
    setIsMobileMenuOpen(false);
  };

  // Handle auth button click
  const handleAuthClick = (item) => {
    if (item.authButton.toLowerCase().includes('signup')) {
      setIsSignupOpen(!isSignupOpen);
    } else if (item.link) {
      window.location.href = item.link;
    }
    setIsMobileMenuOpen(false);
  };

  // Handle signup option click
  const handleSignupOption = (type) => {
    const urls = {
      customer: '/auth/signup?role=customer',
      seller: '/auth/signup?role=seller'
    };
    window.location.href = urls[type];
    setIsSignupOpen(false);
  };

  if (!header) {
    return (
      <header className={styles.header} role="banner">
        <div className={styles.headerInner}>
          <div className={styles.logoSection}>
            <div className={styles.skeletonLogo} />
          </div>
          <div className={styles.searchSection}>
            <div className={styles.searchWrapper}>
              <div className={styles.skeletonSearch} />
            </div>
          </div>
          <nav className={styles.navSection} aria-label="Main navigation">
            <div style={{ display: 'flex', gap: 8 }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} className={styles.skeletonNavItem} />
              ))}
            </div>
          </nav>
          <div className={styles.authSection}>
            <div style={{ display: 'flex', gap: 12 }}>
              {[...Array(2)].map((_, i) => (
                <div key={i} className={styles.skeletonAuthItem} />
              ))}
            </div>
          </div>
        </div>
      </header>
    );
  }

  // Find signup auth item
  const signupAuthItem = header.authLinks?.find(item => 
    item.authButton?.toLowerCase().includes('signup')
  );
  const otherAuthItems = header.authLinks?.filter(item => 
    !item.authButton?.toLowerCase().includes('signup')
  ) || [];

  return (
    <header className={styles.header} role="banner">
      <div className={styles.headerInner}>
        {/* Logo */}
        <div className={styles.logoSection}>
          {header.logo?.url && (
            <Link href="/" className={styles.logoLink} aria-label="Go to homepage">
              <Image
                src={header.logo.url}
                alt={header.logo.alt || "Logo"}
                className={styles.logoImg}
                width={120}
                height={48}
                priority
                quality={90}
              />
            </Link>
          )}
        </div>

        {/* Search Bar */}
        <div className={styles.searchSection}>
          <div className={styles.searchWrapper}>
            <form className={styles.searchForm} role="search" onSubmit={(e) => e.preventDefault()}>
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Search products, brands, categories..."
                aria-label="Search"
                autoComplete="off"
              />
              <svg
                className={styles.searchIcon}
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <button type="submit" className={styles.searchBtn}>Search</button>
            </form>
          </div>
        </div>

        {/* Navigation */}
        <nav 
          className={`${styles.navSection} ${isMobileMenuOpen ? styles.navSectionOpen : ''}`}
          aria-label="Main navigation"
        >
          <ul className={styles.navList} role="menubar">
            {header.navLinks?.slice(0, 6).map((item, index) => (
              <li key={index} className={styles.navItem} role="none">
                <Link
                  href={item.link || '#'}
                  className={styles.navLink}
                  role="menuitem"
                  onClick={handleNavClick}
                >
                  <span className={styles.navIcon} aria-hidden="true">
                    {getNavIcon(index)}
                  </span>
                  {item.navButton}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Auth Section */}
        <div className={styles.authSection}>
          <ul className={styles.authList} role="menubar">
            {otherAuthItems.map((item, index) => (
              <li key={index} className={styles.authItem} role="none">
                <Link
                  href={item.link || '#'}
                  className={`${styles.authBtn} ${styles.authBtnSecondary}`}
                  role="menuitem"
                  onClick={handleNavClick}
                >
                  {item.authButton}
                </Link>
              </li>
            ))}
            
            {/* Signup with Dropdown */}
            {signupAuthItem && (
              <li 
                key="signup" 
                className={styles.authItem} 
                role="none"
                ref={signupRef}
              >
                <button
                  className={`${styles.authBtn} ${styles.authBtnPrimary}`}
                  onClick={() => handleAuthClick(signupAuthItem)}
                  aria-expanded={isSignupOpen}
                  aria-haspopup="true"
                  aria-label={`${signupAuthItem.authButton} options`}
                >
                  {signupAuthItem.authButton}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    style={{ 
                      transition: 'transform 0.3s ease',
                      transform: isSignupOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                    }}
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                
                {/* Signup Dropdown */}
                <div
                  className={`${styles.signupDropdown} ${isSignupOpen ? styles.signupDropdownOpen : ''}`}
                  role="menu"
                  aria-label="Signup options"
                >
                  <button
                    className={styles.signupOption}
                    role="menuitem"
                    onClick={() => handleSignupOption('customer')}
                  >
                    <span className={styles.signupOptionIcon} aria-hidden="true">👤</span>
                    <span>Sign up as Customer</span>
                  </button>
                  <div className={styles.signupDivider} role="separator" />
                  <button
                    className={styles.signupOption}
                    role="menuitem"
                    onClick={() => handleSignupOption('seller')}
                  >
                    <span className={styles.signupOptionIcon} aria-hidden="true">🏪</span>
                    <span>Sign up as Seller</span>
                  </button>
                </div>
              </li>
            )}
          </ul>
        </div>

        {/* Mobile Menu Button */}
        <button
          className={styles.mobileMenuBtn}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-expanded={isMobileMenuOpen}
          aria-controls="main-navigation"
          aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
        >
          <span className={`${styles.mobileMenuLine} ${isMobileMenuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`${styles.mobileMenuLine} ${isMobileMenuOpen ? 'opacity-0' : ''}`} />
          <span className={`${styles.mobileMenuLine} ${isMobileMenuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </div>
    </header>
  );
};

// Helper function to get nav icons based on index
function getNavIcon(index) {
  const icons = [
    '🏠', // Home
    '🛍️', // Shop
    '📦', // Categories
    '🎁', // Offers
    '📞', // Contact
    'ℹ️'  // About
  ];
  return icons[index] || '🔗';
}

export default Header;