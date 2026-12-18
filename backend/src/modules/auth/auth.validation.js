const { z } = require("zod");

// Email validation
const emailSchema = z.string()
    .trim()
    .min(1, "Email is required")
    .max(254, "Email must not exceed 254 characters")
    .email("Invalid email address");

// Password validation (Registration)
const passwordSchema = z.string()
    .min(8, "Password must contain at least 8 characters")
    .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/,
        "Password must contain uppercase, lowercase, number and special character"
    );

// Name validation
const nameSchema = z.string()
    .trim()
    .min(3, "Name must contain at least 3 characters")
    .max(100, "Name must contain less than 100 characters");

// Username validation
const usernameSchema = z.string()
    .trim()
    .min(3, "Username must contain at least 3 characters")
    .max(30, "Username must contain less than 30 characters")
    .regex(
        /^[a-zA-Z0-9_]+$/,
        "Username can only contain letters, numbers and underscores"
    );

// Phone number validation
const phoneNumSchema = z.string()
    .regex(
        /^[0-9]{10}$/,
        "Phone number must contain exactly 10 digits"
    );

const registerValidationsSchema = z.object({
    name: nameSchema,
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    phoneNum: phoneNumSchema
});

const loginPasswordSchema = z.string()
    .min(1, "Password is required");

const loginValidationsSchema = z.object({
    email: emailSchema,
    password: loginPasswordSchema
});


const emailValidationSchema = z.object({
    email: emailSchema
});
const otpValidationSchema = z.object({
    otp: z.string()
        .trim()
        .min(6, "OTP must contain at least 6 characters")
        .max(6, "OTP must contain at most 6 characters")
        .regex(/^\d+$/, "OTP must contain only digits")
});

const newPasswordValidationSchema = z.object({
    newPassword: passwordSchema
});

module.exports = {
    registerValidationsSchema,
    loginValidationsSchema,
    emailValidationSchema,
    otpValidationSchema,
    newPasswordValidationSchema
};
