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

const configData = {
    PORT: process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
    MONGO_URI: process.env.MONGODBURL,
    IMAGEKIT_PUBLIC_KEY: process.env.IMAGEKIT_PUBLIC_KEY,
    IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_URL_ENDPOINT_URL: process.env.IMAGEKIT_URL_ENDPOINT_URL
};

module.exports = configData;