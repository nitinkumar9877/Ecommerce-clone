const validateRegisterMiddleware = (registerValidationsSchema) => {
    return (req, res, next) => {
        const { username, name, email, password, phoneNum } = req.body;
        if (!username, !name, !email, !password, !phoneNum) {
            return res.status(400).json({
                success: true,
                message: "username, name, email, password, phone-Number are required"
            })
        }
        const result = registerValidationsSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                messsage: "This is not a valid data",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            })
        }

        req.data = result.data;
        next();
    }
}

module.exports = { validateRegisterMiddleware };