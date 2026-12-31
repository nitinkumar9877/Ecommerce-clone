import { describe, expect, it } from "vitest";
import { getSafePostLoginRedirect } from "../src/utils/navigation.utils";

describe("getSafePostLoginRedirect", () => {
    it("routes privileged roles to their dashboards", () => {
        expect(getSafePostLoginRedirect("?next=/cart", "admin")).toBe("/admin");
        expect(getSafePostLoginRedirect("?next=/admin", "seller")).toBe("/me-seller");
    });

    it("allows safe customer destinations", () => {
        expect(getSafePostLoginRedirect("?next=/cart", "customer")).toBe("/cart");
        expect(getSafePostLoginRedirect("?next=/products/123", "customer")).toBe("/products/123");
    });

    it("rejects protocol-relative, protected, auth, and seller destinations", () => {
        expect(getSafePostLoginRedirect("?next=//evil.example", "customer")).toBe("/customer");
        expect(getSafePostLoginRedirect("?next=/admin/users", "customer")).toBe("/customer");
        expect(getSafePostLoginRedirect("?next=/login", "customer")).toBe("/customer");
        expect(getSafePostLoginRedirect("?next=/seller/123", "customer")).toBe("/customer");
    });
});
