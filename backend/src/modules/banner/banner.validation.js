const { z } = require("zod");
const internalPath = /^\/(?!\/)[\w/-]*$/;

const bannerValidationSchema = z.object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().min(1, "Description is required"),
    buttonText: z.string().trim().min(1).optional().default("Shop Now"),
    buttonLink: z.string().trim().regex(internalPath, "Button link must be an internal path").optional().default("/products"),
    status: z.enum(["draft", "published"]).optional().default("draft"),
});

module.exports = { bannerValidationSchema, };