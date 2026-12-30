import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AuthProvider } from "../context/auth-context.jsx"
import ThemeControl from "../components/shared/theme-control.jsx";

const themeInitialization = `
try {
  const savedTheme = localStorage.getItem("shopsphere-theme");
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = savedTheme === "dark" || savedTheme === "light"
    ? savedTheme
    : systemTheme;
} catch {
  document.documentElement.dataset.theme = "light";
}
`;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "ShopSphere | Discover your next favorite",
  description: "Explore curated products and save your favorites with ShopSphere.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <Script
          id="theme-initialization"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitialization }}
        />
      </head>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
        <ThemeControl />
      </body>
    </html>
  );
}
