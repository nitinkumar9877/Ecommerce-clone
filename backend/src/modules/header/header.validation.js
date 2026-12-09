const { z } = require("zod");

const internalPath = z
    .string()
    .trim()
    .regex(/^\/(?!\/)[\w\-\/]*$/, "Must be an internal path like /shop");

const navLinkSchema = z.object({
    label: z.string().trim().min(1).max(30),
    path: internalPath,
    order: z.number().int().min(0),
    isVisible: z.boolean().default(true),
});

const authLinkSchema = z.object({
    key: z.enum(["login", "registerCustomer", "registerSeller"]),
    label: z.string().trim().min(1).max(30),
    path: internalPath,
});

const updateHeaderSchema = z.object({
    searchPlaceholder: z.string().trim().min(1).max(50).default("Search products..."),
    registerLabel: z.string().trim().min(1).max(20).default("Register"),
    navLinks: z
        .array(navLinkSchema)
        .min(2, "At least 2 nav links required")
        .max(5, "Maximum 5 nav links allowed"),
    authLinks: z
        .array(authLinkSchema)
        .length(3, "Exactly 3 auth links required")
        .refine(
            (links) => new Set(links.map((l) => l.key)).size === 3,
            "Each auth link key must appear exactly once"
        ),
});

module.exports = { updateHeaderSchema };