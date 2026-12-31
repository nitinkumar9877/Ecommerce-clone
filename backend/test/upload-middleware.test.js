const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const request = require("supertest");
const { uploadProductImages } = require("../src/middleware/products.middleware.js");

const createUploadApp = () => {
    const app = express();
    app.post("/images", uploadProductImages, (req, res) => {
        res.sendStatus(204);
    });
    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);
        const statusCode = error.statusCode || error.status || 500;
        res.status(statusCode).json({
            success: false,
            message: statusCode === 500 ? "Internal server error" : error.message
        });
    });
    return app;
};

test("unsupported image types return a client error", async () => {
    const response = await request(createUploadApp())
        .post("/images")
        .attach("images", Buffer.from("not-an-image"), {
            filename: "image.gif",
            contentType: "image/gif"
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.message, "Only JPEG, PNG, and WebP images are allowed");
});

test("oversized product images return 413", async () => {
    const response = await request(createUploadApp())
        .post("/images")
        .attach("images", Buffer.alloc(2 * 1024 * 1024 + 1), {
            filename: "large.png",
            contentType: "image/png"
        });

    assert.equal(response.status, 413);
    assert.equal(response.body.message, "Image must not exceed 2 MB");
});
