const { AUTH_MESSAGES } = require("./auth.constants.js")
const { registerAccount, createSession, loginAccount, logoutAccount } = require('./auth.service.js')
const registerUser = async (req, res) => {
    try {
        const role = "customer";
        const isApproved = true;
        const user = await registerAccount(req.data, role, isApproved);
        await createSession(user, req, res)
        return res.status(200).json({
            success: true,
            messgae: AUTH_MESSAGES.REGISTER_SUCCESS
        })
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: AUTH_MESSAGES.CREATE_ACCOUNT_ERROR,
            error: error.message
        })
    }
};

const registerSeller = async (req, res) => {
    try {
        const role = "seller";
        const isApproved = false;
        const user = await registerAccount(req.data, role, isApproved);
        await createSession(user, req, res)
        return res.status(200).json({
            success: true,
            messgae: AUTH_MESSAGES.REGISTER_SUCCESS
        })
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: AUTH_MESSAGES.CREATE_ACCOUNT_ERROR,
            error: error.message
        })
    }
}

const registerAdmin = async (req, res) => {
    try {
        const role = "admin";
        const isApproved = true;
        const user = await registerAccount(req.data, role, isApproved);
        await createSession(user, req, res)
        return res.status(200).json({
            success: true,
            messgae: AUTH_MESSAGES.REGISTER_SUCCESS
        })
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: AUTH_MESSAGES.CREATE_ACCOUNT_ERROR,
            error: error.message
        })
    }
}

const login = async (req, res) => {
    try {
        const user = await loginAccount(req.data);
        await createSession(user, req, res)
        return res.status(200).json({
            success: true,
            message: AUTH_MESSAGES.LOGIN_SUCCESS
        })
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: AUTH_MESSAGES.LOGIN_ACCOUNT_ERROR,
            error: error.message
        })
    }
}

const logout = async (req, res) => {
    try {
        const user = req.user;
        await logoutAccount(user, req, res);

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Logout failed",
            error: error.message
        });
    }
};


module.exports = { registerUser, registerSeller, registerAdmin, login, logout }