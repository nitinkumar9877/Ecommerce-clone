const { z } = require("zod");

// Common validation rules
const emailSchema = z.string()
    .trim()
    .email("Invalid email address");

const passwordSchema = z.string()
    .min(8, "Password must contain at least 8 characters")
    .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
        "Password must contain uppercase, lowercase, number and special character"
    );

// Registration-only validation rules
const nameSchema = z.string()
    .trim()
    .min(3, "Name must contain at least 3 characters")
    .max(100, "Name must be less than 100 characters");

const usernameSchema = z.string()
    .trim()
    .min(3, "Username must contain at least 3 characters")
    .max(30, "Username must be less than 30 characters");

const phoneNumSchema = z.string()
    .regex(
        /^[0-9]{10}$/,
        "Phone number must contain exactly 10 digits"
    );

// Registration schema
const registerValidationsSchema = z.object({
    name: nameSchema,
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    phoneNum: phoneNumSchema
});

// Login schema - password just needs to be a string (not validated for complexity on login)
const loginPasswordSchema = z.string().min(1, "Password is required");

const loginValidationsSchema = z.object({
    email: emailSchema,
    password: loginPasswordSchema
});

module.exports = {
    registerValidationsSchema,
    loginValidationsSchema
};