const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.FRONTEND_URL = "http://localhost:3001";
const app = require("../src/app.js");

test("checkout preflight allows X-Idempotency-Key", async () => {
    const response = await request(app)
        .options("/api/customer/order/stripe-webhook/checkOut")
        .set("Origin", "http://localhost:3001")
        .set("Access-Control-Request-Method", "POST")
        .set(
            "Access-Control-Request-Headers",
            "content-type,x-idempotency-key,idempotency-key"
        );

    assert.equal(response.status, 204);
    assert.match(
        response.headers["access-control-allow-headers"],
        /X-Idempotency-Key/i
    );
    assert.match(
        response.headers["access-control-allow-headers"],
        /Idempotency-Key/i
    );
});

test("request ID generates a valid header for missing or unsafe values", async () => {
    const missing = await request(app).get("/missing-route");
    assert.equal(missing.status, 404);
    assert.match(missing.headers["x-request-id"], /^[A-Za-z0-9._~-]{1,128}$/);

    const unsafe = await request(app)
        .get("/missing-route")
        .set("X-Request-ID", "unsafe id");
    assert.equal(unsafe.status, 404);
    assert.notEqual(unsafe.headers["x-request-id"], "unsafe id");
});

test("valid request ID is preserved", async () => {
    const response = await request(app)
        .get("/missing-route")
        .set("X-Request-ID", "correlation-123");

    assert.equal(response.status, 404);
    assert.equal(response.headers["x-request-id"], "correlation-123");
});
