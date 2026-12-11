const { z } = require('zod');
const urlRegex = /^(https?|ftp):\/\/[^\s/$.?#].[^\s]*$/i; // Regex to validate URLs;
const productNameSchema = z.string().min(3, "Name must be at least 3 characters").max(150, "Name cannot exceed 150 characters");
const descriptionSchema = z.string().max(5000, "Description cannot exceed 5000 characters");
const priceSchema = z.coerce.number().min(0, "Price cannot be negative");
const stockSchema = z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative");
const categorySchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID");
const sellerSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid seller ID");
const imagesSchema = z.array(z.object({
    url: z.string().regex(urlRegex, "Invalid image URL"),
    fileId: z.string()
})).min(1, "Product must have at least 1 image").max(5, "Product cannot have more than 5 images");
const isActiveSchema = z.boolean().optional(); // Optional boolean for admin check

const createProductSchema = z.object({
    productName: productNameSchema,
    description: descriptionSchema,
    price: priceSchema,
    stock: stockSchema,
    category: categorySchema,
    isActive: isActiveSchema
});

module.exports = { createProductSchema };