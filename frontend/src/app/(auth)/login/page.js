"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/app/components/common/header";
import api from "@/app/services/api.service";
import styles from "../../components/stylesheets/loginpage.module.scss";
import { getAuthStatus, handleLogin } from "@/app/services/authApi/auth";
import { useRouter } from "next/navigation";
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await handleLogin({ email, password });
      if (!response.success) {
        setErrorMessage(response.message || "Login failed. Please try again.");
        return;
      }
      setSuccessMessage(response.success || "You are signed in.");
      if (response.role === "admin") {
        router.replace("/admin/dashboard");
      } else if (response.role === "seller") {
        router.replace("/seller/dashboard");
      } else if (response.role === "customer") {
        router.replace("/customer/dashboard");
      } else {
        setErrorMessage("Unknown user role. Please contact support.");
      }
    } catch (error) {
      setErrorMessage(
        error.message || "We couldn't sign you in. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await getAuthStatus();
        if (!response.success) {
          return;
        }
        const role = response.data.role;
        if (role === "admin") {
          router.replace("/admin/dashboard");
        } else if (role === "seller") {
          router.replace("/seller/dashboard");
        } else if (role === "customer") {
          router.replace("/customer/dashboard");
        }

      } catch (error) {
        console.error("Error checking authentication status:", error);
      }
    };

    checkAuthStatus();
  }, []);

  return (
    <>
      <Header />
      <main className={styles.loginPage}>
        <section className={styles.loginLayout} aria-labelledby="welcome-title">
          <div className={styles.welcomePanel}>
            <div className={styles.welcomeContent}>
              <span className={styles.eyebrow}>YOUR NEXT FIND IS WAITING</span>
              <h1 id="welcome-title">Good to see you again.</h1>
              <p>
                Sign in to pick up where you left off and make your next great
                find.
              </p>
              <div className={styles.welcomeRule} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className={styles.welcomeNote}>A better kind of everyday shopping.</span>
            </div>
            <div className={styles.panelIndex} aria-hidden="true">01 / WELCOME BACK</div>
          </div>

          <div className={styles.formPanel}>
            <div className={styles.formContent}>
              <span className={styles.formEyebrow}>MEMBER SIGN IN</span>
              <h2>Sign in</h2>
              <p className={styles.formIntro}>Enter your details to access your account.</p>

              <form className={styles.loginForm} onSubmit={handleSubmit}>
                <label className={styles.field} htmlFor="email">
                  <span>Email address</span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </label>

                <label className={styles.field} htmlFor="password">
                  <span>Password</span>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </label>

                <div className={styles.formOptions}>
                  <label className={styles.rememberOption}>
                    <input type="checkbox" name="remember" />
                    <span>Remember me</span>
                  </label>
                  <Link className={styles.textLink} href="/forgot-password">
                    Forgot password?
                  </Link>
                </div>

                {errorMessage && (
                  <p className={styles.errorMessage} role="alert">{errorMessage}</p>
                )}
                {successMessage && (
                  <p className={styles.successMessage} role="status">{successMessage}</p>
                )}

                <button className={styles.submitButton} type="submit" disabled={isSubmitting}>
                  <span>{isSubmitting ? "Signing in..." : "Sign in to your account"}</span>
                  {!isSubmitting && (
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  )}
                </button>
              </form>

              <p className={styles.signupPrompt}>
                New here? <Link href="/register">Create an account</Link>
              </p>
              <div className={styles.secureNote}>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 2.5 4 5v4.4c0 3.8 2.6 6.7 6 8.1 3.4-1.4 6-4.3 6-8.1V5l-6-2.5Z" />
                  <path d="m7.5 10 1.7 1.7 3.5-3.5" />
                </svg>
                Your details are protected and never shared.
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

