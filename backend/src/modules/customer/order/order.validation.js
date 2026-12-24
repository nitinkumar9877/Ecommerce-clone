const { z } = require("zod");

const productSchema = z.object({
    productId: z.string().regex(
        /^[0-9a-fA-F]{24}$/,
        "Invalid product ID"
    ),
    quantity: z.number().int().min(1).max(1000)
});

const shippingAddressSchema = z.object({
    name: z.string().min(3),
    phoneNum: z.string().regex(/^[0-9]{10}$/),
    addressLine: z.string().min(5),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^[0-9]{6}$/),
    country: z.string().min(2)
});

const createCodOrderSchema = z.object({
    products: z.array(productSchema)
        .min(1)
        .max(50)
        .superRefine((products, context) => {
            const productIds = new Set();
            products.forEach((product, index) => {
                if (productIds.has(product.productId)) {
                    context.addIssue({
                        code: "custom",
                        path: [index, "productId"],
                        message: "Duplicate product IDs are not allowed"
                    });
                }
                productIds.add(product.productId);
            });
        }),
    shippingAddress: shippingAddressSchema
});

module.exports = { createCodOrderSchema };