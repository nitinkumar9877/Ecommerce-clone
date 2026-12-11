const {z}= require("zod");
const createCategorySchema = z.object({
    categoryType: z.string().min(3, "Category type is required"),
    description: z.string().optional(),
    isApprove: z.boolean().optional()
});

module.exports = { createCategorySchema };