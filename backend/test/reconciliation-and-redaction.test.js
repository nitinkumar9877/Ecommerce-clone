const test = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV = "test";
process.env.PORT = "5000";
process.env.MONGODBURL = "mongodb://127.0.0.1:27017/test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-characters";
process.env.FRONTEND_URL = "http://localhost:3000";
process.env.IMAGEKIT_PUBLIC_KEY = "test";
process.env.IMAGEKIT_PRIVATE_KEY = "test";
process.env.IMAGEKIT_URL_ENDPOINT_URL = "https://ik.imagekit.io/test";
process.env.EMAIL_HOST = "localhost";
process.env.EMAIL_PORT = "1025";
process.env.EMAIL_USER = "test";
process.env.EMAIL_PASSWORD = "test";
process.env.EMAIL_FROM = "test@example.com";
process.env.ENCRYPTION_METHOD = "test";
process.env.STRIPE_PUBLISHABLE_KEY = "pk_test";
process.env.STRIPE_SECRET_KEY = "sk_test";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.STRIPE_CURRENCY = "inr";
const {
    preserveReconciliationState
} = require("../src/modules/customer/order/payment/payment.services.js");
const { redact } = require("../src/utils/logger.js");

test("AggregateError retains reconciliation metadata", () => {
    const aggregate = new AggregateError(
        [new Error("database failure")],
        "Checkout failed"
    );
    const source = {
        reconciliationRequired: true,
        reconciliationReason: "Stripe outcome uncertain"
    };
    const preserved = preserveReconciliationState(aggregate, source);
    assert.equal(preserved.reconciliationRequired, true);
    assert.equal(preserved.reconciliationReason, "Stripe outcome uncertain");
});

test("nested snake_case and token fields are redacted", () => {
    const result = redact({
        auth: {
            refresh_token: "secret-refresh",
            access_token: "secret-access",
            jwt_secret: "secret-jwt"
        },
        payment: {
            payment_card_number: "4111111111111111",
            client_secret: "secret-client"
        }
    });
    assert.equal(result.auth.refresh_token, "[REDACTED]");
    assert.equal(result.auth.access_token, "[REDACTED]");
    assert.equal(result.auth.jwt_secret, "[REDACTED]");
    assert.equal(result.payment.payment_card_number, "[REDACTED]");
    assert.equal(result.payment.client_secret, "[REDACTED]");
});
