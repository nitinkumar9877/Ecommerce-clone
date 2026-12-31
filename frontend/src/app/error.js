"use client";

import { useEffect } from "react";
import { FiAlertCircle } from "react-icons/fi";

export default function ErrorPage({ error, reset }) {
    useEffect(() => {
        if (error) {
            console.error(error);
        }
    }, [error]);

    return (
        <main role="alert" style={{ minHeight: "50vh", display: "grid", placeItems: "center", padding: "2rem" }}>
            <section style={{ maxWidth: "32rem", textAlign: "center" }}>
                <FiAlertCircle aria-hidden="true" size={32} />
                <h1>Something went wrong</h1>
                <p>We could not load this page. Please try again.</p>
                <button type="button" onClick={() => reset()}>Try again</button>
            </section>
        </main>
    );
}
