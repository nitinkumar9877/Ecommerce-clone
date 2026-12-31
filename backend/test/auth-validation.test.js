const test = require("node:test");
const assert = require("node:assert/strict");
const {
    registerValidationsSchema,
    otpValidationSchema
} = require("../src/modules/auth/auth.validation.js");
const jwt = require("jsonwebtoken");

test("registration rejects weak passwords", () => {
    const result = registerValidationsSchema.safeParse({
        name: "Test User",
        username: "test_user",
        email: "test@example.com",
        password: "weak",
        phoneNum: "9876543210"
    });
    assert.equal(result.success, false);
});

test("registration accepts a strong password", () => {
    const result = registerValidationsSchema.safeParse({
        name: "Test User",
        username: "test_user",
        email: "test@example.com",
        password: "StrongPass1!",
        phoneNum: "9876543210"
    });
    assert.equal(result.success, true);
});

test("OTP validation accepts exactly six digits", () => {
    assert.equal(otpValidationSchema.safeParse({ otp: "123456" }).success, true);
    assert.equal(otpValidationSchema.safeParse({ otp: "12345" }).success, false);
});

test("access and refresh JWT payloads use separate token types", () => {
    process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-characters";
    process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-characters";
    process.env.NODE_ENV = "test";
    process.env.PORT = "5000";
    process.env.MONGODBURL = "mongodb://127.0.0.1:27017/test";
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
    process.env.FRONTEND_URL = "http://localhost:3000";

    delete require.cache[require.resolve("../src/config/environment.config.js")];
    delete require.cache[require.resolve("../src/utils/cookies.utils.js")];
    const { generateToken } = require("../src/utils/cookies.utils.js");
    const tokens = generateToken({
        userid: "507f1f77bcf86cd799439011",
        role: "customer",
        deviceId: "test-device"
    });
    assert.ok(tokens?.accessToken);
    assert.ok(tokens?.refreshToken);

    const accessPayload = jwt.verify(
        tokens.accessToken,
        "test-access-secret-at-least-32-characters",
        { algorithms: ["HS256"] }
    );
    const refreshPayload = jwt.verify(
        tokens.refreshToken,
        "test-refresh-secret-at-least-32-characters",
        { algorithms: ["HS256"] }
    );
    assert.equal(accessPayload.tokenType, "access");
    assert.equal(refreshPayload.tokenType, "refresh");
});
