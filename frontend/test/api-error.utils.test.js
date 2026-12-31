import { describe, expect, it } from "vitest";
import { getApiErrorMessage } from "../src/utils/api-error.utils";

describe("getApiErrorMessage", () => {
    it("returns backend messages and avoids exposing raw objects", () => {
        expect(getApiErrorMessage({
            response: { data: { message: "Please sign in again." } },
        }, "Fallback")).toBe("Please sign in again.");
    });

    it("provides safe timeout and network messages", () => {
        expect(getApiErrorMessage({ code: "ECONNABORTED" })).toContain("timed out");
        expect(getApiErrorMessage({ message: "Network Error" })).toContain("offline");
    });

    it("uses a caller-provided fallback", () => {
        expect(getApiErrorMessage({ message: "Unexpected" }, "Checkout failed")).toBe("Unexpected");
        expect(getApiErrorMessage({}, "Checkout failed")).toBe("Checkout failed");
    });
});
