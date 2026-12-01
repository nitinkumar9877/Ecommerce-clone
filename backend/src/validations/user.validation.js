const { z } = require("zod");

const registerValidationsSchema = z.object({
    name: z.string().trim().min(3, "Name must contain at least 3 characters").max(100, "Name must be less than 100 characters"),

    username: z.string().trim().min(3, "Username must contain at least 3 characters").max(30, "Username must be less than 30 characters"),

    email: z.string().trim().email("Invalid email address"),

    password: z.string().min(8, "Password must contain at least 8 characters")
        .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
            "Password must contain uppercase, lowercase, number and special character"
        ),

    phoneNum: z.string().regex(/^[0-9]{10}$/, "Phone number must contain exactly 10 digits")
});


const loginValidationsSchema = z.object({

    email: z.string().trim().email("Invalid email address"),

    password: z.string().min(8, "Password must contain at least 8 characters")
        .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
            "Password must contain uppercase, lowercase, number and special character"
        ),
});
module.exports = { registerValidationsSchema, loginValidationsSchema };
