const { AUTH_MESSAGES } = require("./auth.constants.js")
const { registerAccount, createSession, loginAccount, logoutAccount, compaireOldAndUserPassword, setNewPassword, ensureDeviceIdCookie } = require('./auth.service.js')
const registerUser = async (req, res) => {
    try {
        const role = "customer";
        const isApproved = true;
        const user = await registerAccount(req.data, role, isApproved);
        const deviceId = ensureDeviceIdCookie(res, req);
        await createSession(user, req, res, deviceId)
        return res.status(200).json({
            success: true,
            message: AUTH_MESSAGES.REGISTER_SUCCESS,
            role: user.role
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
        const deviceId = ensureDeviceIdCookie(res, req);
        await createSession(user, req, res, deviceId)
        return res.status(200).json({
            success: true,
            message: AUTH_MESSAGES.REGISTER_SUCCESS,
            role: user.role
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
        const deviceId = ensureDeviceIdCookie(res, req);
        await createSession(user, req, res, deviceId)
        return res.status(200).json({
            success: true,
            message: AUTH_MESSAGES.REGISTER_SUCCESS,
            role: user.role
        })
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: AUTH_MESSAGES.CREATE_ACCOUNT_ERROR,
            error: error.message
        })
    }
};

const login = async (req, res) => {
    try {
        const user = await loginAccount(req.data);
        const deviceId = ensureDeviceIdCookie(res, req);
        await createSession(user, req, res, deviceId)
        return res.status(200).json({
            success: true,
            message: AUTH_MESSAGES.LOGIN_SUCCESS,
            role: user.role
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

const genNewAccessToken = async (req, res) => {
    try {
        const user = req.user;
        await createSession(user, req, res);
        return res.status(200).json({
            success: true,
            message: "New access token generated successfully",
            role: user.role
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Failed to generate new access token",
            error: error.message
        });
    }
};

const resetPassword = async (req, res) => {
    try {
        const user = req.user;
        const { oldPassword, newPassword } = req.body;
        const response = await compaireOldAndUserPassword(user._id, oldPassword);
        console.log("response : ", response);
        if (!response) {
            return res.status(400).json({
                success: false,
                message: "Please Enter the correct old Password"
            })
        }
        console.log("old password is verified")
        if (oldPassword == newPassword) {
            return res.status(400).json({
                success: false,
                message: "Old password and new password is same"
            })
        }
        await setNewPassword(user._id, newPassword);
        return res.status(200).json({
            success: true,
            message: "password upate successFully",
            role: user.role
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Failed to reset the password",
            error: error.message
        });
    }
}

module.exports = { registerUser, registerSeller, registerAdmin, login, logout, genNewAccessToken, resetPassword }