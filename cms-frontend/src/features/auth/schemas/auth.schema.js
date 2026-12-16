import { z } from "zod";
export const registerSchema = z.object({
    name: z.string().min(3, { message: "Name must be at least 3 characters long" }),
    username: z.string().min(3, { message: "Username must be at least 3 characters long" }),
    phoneNum: z.string().regex(/^\d{10}$/, { message: "Invalid phone number" }),
    email: z.string().email({ message: "Invalid email address" }),
    password: z.string().min(6, { message: "Password must be at least 6 characters long" })
        .regex(/^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/,
            { message: "Password must contain at least one uppercase letter, one number, and one special character" })
});

export const loginSchema = z.object({
    email: z.string().email({ message: "Invalid email address" }),
    password: z.string().min(6, { message: "Password must be at least 6 characters long" }),
});