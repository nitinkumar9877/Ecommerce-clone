const AUTH_MESSAGES = {
    REGISTER_SUCCESS: "Account registered successfully",
    LOGIN_SUCCESS: "Login successful",
    EMAIL_EXISTS: "An account with this email already exists",
    PHONE_EXISTS: "An account with this phone number already exists",
    CREATE_ACCOUNT_ERROR: "Fail to create an Account",
    LOGIN_ACCOUNT_ERROR: "Fail to login an Account",
    INVALID_CREDENTIALS: "User not Found",
    PASSWORD_ERROR: "Password is not same",
    USER_NOT_EXIT:"User not exits"
};

const USER_ROLES = {
    CUSTOMER: "customer",
    SELLER: "seller",
    ADMIN: "admin",
};

module.exports = { AUTH_MESSAGES, USER_ROLES }