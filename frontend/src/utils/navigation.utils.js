export function getSafePostLoginRedirect(search, role) {
    const next = new URLSearchParams(search).get("next");
    const safeNext = next?.startsWith("/") && !next.startsWith("//")
        ? next.split(/[?#]/)[0]
        : "";

    if (role === "admin") return "/admin";
    if (role === "seller") return "/me-seller";

    const protectedPaths = [
        "/admin",
        "/me-seller",
        "/header",
        "/login",
        "/user-register",
        "/seller-register",
        "/forget-password",
    ];
    const isProtectedOrAuthPage = protectedPaths.some((path) =>
        safeNext === path || safeNext.startsWith(`${path}/`)
    );
    const isSellerPublicPage = safeNext === "/seller" || safeNext.startsWith("/seller/");

    return safeNext && !isProtectedOrAuthPage && !isSellerPublicPage
        ? safeNext
        : "/customer";
}
