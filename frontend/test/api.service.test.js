import axios from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    getApiPath,
    refreshSession,
    shouldSkipAccessToken,
    shouldSkipRefresh,
} from "../src/services/api.service";
import { tokenManager } from "../src/services/token-manager";

describe("Axios endpoint matching", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        tokenManager.clearToken();
    });

    it("normalizes absolute URLs and query strings", () => {
        expect(getApiPath("http://localhost:2222/api/auth/logout?source=ui")).toBe("/auth/logout");
        expect(getApiPath("/auth/login")).toBe("/auth/login");
    });

    it("does not match public endpoints by unsafe substring", () => {
        expect(shouldSkipAccessToken("/auth/login")).toBe(true);
        expect(shouldSkipAccessToken("/auth/login-history")).toBe(false);
        expect(shouldSkipAccessToken("/customer/order/auth/register")).toBe(false);
        expect(shouldSkipRefresh("/auth/logout")).toBe(true);
        expect(shouldSkipRefresh("/customer/order/123")).toBe(false);
    });

    it("excludes every public auth endpoint exactly", () => {
        for (const endpoint of [
            "/auth/login",
            "/auth/register",
            "/auth/register/seller",
            "/auth/register/admin",
            "/auth/gen-new-access-token",
        ]) {
            expect(shouldSkipAccessToken(endpoint)).toBe(true);
        }
    });

    it("shares one refresh request between concurrent session restores", async () => {
        const responseData = {
            success: true,
            accessToken: "rotated-access-token",
        };
        const post = vi.spyOn(axios, "post").mockImplementation(
            () => new Promise((resolve) => {
                setTimeout(() => resolve({ data: responseData }), 10);
            })
        );

        const [first, second] = await Promise.all([
            refreshSession(),
            refreshSession(),
        ]);

        expect(post).toHaveBeenCalledTimes(1);
        expect(first).toEqual(responseData);
        expect(second).toEqual(responseData);
        expect(tokenManager.getToken()).toBe("rotated-access-token");
    });
});
