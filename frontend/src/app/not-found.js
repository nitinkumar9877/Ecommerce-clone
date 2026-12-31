import Link from "next/link";
import { FiArrowLeft, FiPackage } from "react-icons/fi";

export default function NotFound() {
    return (
        <main style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: "2rem" }}>
            <section style={{ maxWidth: "32rem", textAlign: "center" }}>
                <FiPackage aria-hidden="true" size={40} />
                <h1>Page not found</h1>
                <p>The page you requested does not exist or may have moved.</p>
                <Link href="/"><FiArrowLeft aria-hidden="true" /> Back to ShopSphere</Link>
            </section>
        </main>
    );
}
