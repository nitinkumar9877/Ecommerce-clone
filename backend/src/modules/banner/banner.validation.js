const { z } = require("zod");
const urlRegex = /^(https?|ftp):\/\/[^\s/$.?#].[^\s]*$/i;
const titleSchema = z.string().min(1, "Title is required").trim();
const descriptionSchema = z.string().min(1, "Description is required").trim();
const buttonTextSchema = z.string().optional().trim();
const buttonLinkSchema = z.string().regex(urlRegex, "Invalid URL format").optional().trim();
const statusSchema = z.enum(["draft", "published"]).optional();

const bannerValidationSchema = z.object({
    title: titleSchema,
    description: descriptionSchema,
    buttonText: buttonTextSchema,
    buttonLink: buttonLinkSchema,
    status: statusSchema,
});

module.exports = { bannerValidationSchema };