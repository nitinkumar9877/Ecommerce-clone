const dotenv = require("dotenv")
dotenv.config();

if (!process.env.PORT) {
    throw new Error('Port is not define in the environment varibale');
};

if (!process.env.NODE_ENV) {
    throw new Error('NODE_ENV is not define in the environment variable');
};

if (!process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_REFRESH_SECRET is not define in the environment variable');
};

if (!process.env.JWT_ACCESS_SECRET) {
    throw new Error('JWT_ACCESS_SECRET is new define in the environment variable');
};

if (!process.env.MONGODBURL) {
    throw new Error('MONGODBURL is not define in the environment variable');
};

if (!process.env.IMAGEKIT_PUBLIC_KEY) {
    throw new Error("IMAGEKIT_PUBLIC_KEY is not define in the environment variable");
};

if (!process.env.IMAGEKIT_PRIVATE_KEY) {
    throw new Error("IMAGEKIT_PRIVATE_KEY is not define in the environment variable");
};

if (!process.env.IMAGEKIT_URL_ENDPOINT_URL) {
    throw new Error("IMAGEKIT_URL_ENDPOINT_URL is not define in the environment varibale");
};

if (!process.env.EMAIL_HOST) {
    throw new Error("EMAIL_HOST is not define in the environment variable");
};

if (!process.env.EMAIL_PORT) {
    throw new Error("EMAIL_PORT is not define in the environment variable");
};

if (!process.env.EMAIL_USER) {
    throw new Error("EMAIL_USER is not define in the environment variable");
};

if (!process.env.EMAIL_PASSWORD) {
    throw new Error("EMAIL_PASSWORD is not define in the environment variable");
};

if (!process.env.EMAIL_FROM) {
    throw new Error("EMAIL_FROM is not define in the environment variable");
};

if (!process.env.ENCRYPTION_METHOD) {
    throw new Error("ENCRYPTION_METHOD is not define in the environment variable");
};

if (!process.env.STRIPE_PUBLISHABLE_KEY) {
    throw new Error("STRIPE_PUBLISHABLE_KEY is not define in the environment variable");
};

if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not define in the environment variable");
};

if (!process.env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not define in the environment variable");
};

if (!process.env.STRIPE_CURRENCY) {
    throw new Error("STRIPE_CURRENCY is not define in the environment variable");
};

const frontendUrl = process.env.FRONTEND_URL ||
    (process.env.NODE_ENV === "production"
        ? null
        : "http://localhost:3000");

if (process.env.NODE_ENV === "production" && !frontendUrl) {
    throw new Error("FRONTEND_URL is not define in the environment variable");
};

const configData = {
    PORT: process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
    MONGO_URI: process.env.MONGODBURL,
    IMAGEKIT_PUBLIC_KEY: process.env.IMAGEKIT_PUBLIC_KEY,
    IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_URL_ENDPOINT_URL: process.env.IMAGEKIT_URL_ENDPOINT_URL,
    EMAIL_HOST: process.env.EMAIL_HOST,
    EMAIL_PORT: process.env.EMAIL_PORT,
    EMAIL_USER: process.env.EMAIL_USER,
    EMAIL_PASSWORD: process.env.EMAIL_PASSWORD,
    EMAIL_FROM: process.env.EMAIL_FROM,
    ENCRYPTION_METHOD: process.env.ENCRYPTION_METHOD,
    STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_CURRENCY: process.env.STRIPE_CURRENCY,
    FRONTEND_URL: frontendUrl
};

module.exports = configData;