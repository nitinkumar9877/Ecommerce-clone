const bannerValidationMiddleware = async (req, res, next) => {
    try {
        const { title, description, buttonText, buttonLink, status } = req.body;
        if (!title || !description || !buttonText || !buttonLink || !status) {
            return res.status(400).json({ message: "All fields are required" });
        }
        const validatedData = bannerValidationSchema.safeParse({ title, description, buttonText, buttonLink, status });
        if (!validatedData.success) {
            return res.status(400).json({ message: "Validation failed", errors: validatedData.error.errors });
        }
        req.validatedData = validatedData.data;
        next();
    } catch (error) {
        return res.status(500).json({ message: "Data is not validate" });
    }
};

module.exports = { bannerValidationMiddleware };