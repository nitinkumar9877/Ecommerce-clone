const { AUTH_MESSAGES } = require("./auth.constants.js")
const { registerAccount,
    createSession,
    loginAccount,
    logoutAccount,
    compaireOldAndUserPassword,
    setNewPassword,
    ensureDeviceIdCookie,
    generateAndSendOtp,
    saveOtpInDb,
    verifyOtpService,
    updateOtpAttempts,
    completePasswordReset,
    changePasswordAndRevokeSessions
} = require('./auth.service.js')
const { verifyOtp, generateOtp } = require("./utils/otp.utils.js");
const userModel = require("../../model/user.model.js");
const { getRequestId } = require("./utils/requestId.utils.js");
const PasswordForgetModel = require("../../model/password-reset.model.js");
const { sendOtpEmail } = require("./utils/email.utils.js");
const { clearCookies } = require("../../utils/cookies.utils.js");
const logger = require("../../utils/logger.js");

const registerUser = async (req, res) => {
    try {
        const role = "customer";
        const isApproved = true;
        const user = await registerAccount(req.data, role, isApproved);
        const deviceId = ensureDeviceIdCookie(res, req);
        const accessToken = await createSession(user, req, res, deviceId)
        return res.status(201).json({
            success: true,
            message: AUTH_MESSAGES.REGISTER_SUCCESS,
            role: user.role,
            accessToken: accessToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {
        return res.status(
            [AUTH_MESSAGES.EMAIL_EXISTS, AUTH_MESSAGES.PHONE_EXISTS].includes(error.message) ? 409 : 500
        ).json({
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
        const accessToken = await createSession(user, req, res, deviceId)
        return res.status(201).json({
            success: true,
            message: AUTH_MESSAGES.REGISTER_SUCCESS,
            role: user.role,
            accessToken: accessToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {
        return res.status(
            [AUTH_MESSAGES.EMAIL_EXISTS, AUTH_MESSAGES.PHONE_EXISTS].includes(error.message) ? 409 : 500
        ).json({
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
        const accessToken = await createSession(user, req, res, deviceId)
        return res.status(201).json({
            success: true,
            message: AUTH_MESSAGES.REGISTER_SUCCESS,
            role: user.role,
            accessToken: accessToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {
        return res.status(
            [AUTH_MESSAGES.EMAIL_EXISTS, AUTH_MESSAGES.PHONE_EXISTS].includes(error.message) ? 409 : 500
        ).json({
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
        const accessToken = await createSession(user, req, res, deviceId)
        return res.status(200).json({
            success: true,
            message: AUTH_MESSAGES.LOGIN_SUCCESS,
            role: user.role,
            accessToken: accessToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {
        return res.status(
            error.message === AUTH_MESSAGES.USER_NOT_EXIT || error.message === AUTH_MESSAGES.PASSWORD_ERROR ? 401 : 500
        ).json({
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
        const deviceId = ensureDeviceIdCookie(res, req);
        const accessToken = await createSession(user, req, res, deviceId);
        return res.status(200).json({
            success: true,
            message: "New access token generated successfully",
            role: user.role,
            accessToken
        });
    } catch (error) {
        return res.status(500).json({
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
        if (typeof oldPassword !== "string" || !oldPassword) {
            return res.status(400).json({
                success: false,
                message: "Please provide the current password"
            });
        }
        const response = await compaireOldAndUserPassword(user._id, oldPassword);
        if (!response) {
            return res.status(400).json({
                success: false,
                message: "Please Enter the correct old Password"
            })
        }
        if (oldPassword == newPassword) {
            return res.status(400).json({
                success: false,
                message: "Old password and new password is same"
            })
        }
        await changePasswordAndRevokeSessions(user._id, newPassword);
        clearCookies(res);
        return res.status(200).json({
            success: true,
            message: "password upate successFully",
            role: user.role
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to reset the password",
            error: error.message
        });
    }
}

const getMe = async (req, res) => {
    try {
        const user = req.user;
        return res.status(200).json({
            success: true,
            message: "User data retrieved successfully",
            data: user
        });
    } catch (error) {
        
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            result: error.message
        });
    }
};

const forgotPasswordOtp = async (req, res) => {
    try {
        const { email } = req.data;
        const user = await userModel.findOne({ email: email.toLowerCase() });
        const deviceId = ensureDeviceIdCookie(res, req);
        let requestId;
        if (user) {
            req.user = user;
            const otp = generateOtp();
            requestId = await saveOtpInDb(req, res, otp, deviceId);
            try {
                await sendOtpEmail({
                    to: user.email,
                    otp,
                    username: user.username
                });
                await PasswordForgetModel.findOneAndUpdate(
                    { resetRequestId: requestId },
                    { $set: { deliveryStatus: "DELIVERED" } }
                );
            } catch (emailError) {
                await PasswordForgetModel.findOneAndUpdate(
                    { resetRequestId: requestId },
                    {
                        $set: {
                            otpHash: null,
                            deliveryStatus: "FAILED",
                            consumedAt: new Date()
                        }
                    }
                );
                return res.status(200).json({
                    success: true,
                    message: "If an account exists, an OTP has been sent",
                    requestId: getRequestId()
                });
            }
        } else {
            requestId = getRequestId();
        }
        return res.status(200).json({
            success: true,
            message: "If an account exists, an OTP has been sent",
            requestId
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: "Failed to send OTP",
            error: error.message
        });
    }
};

const verifyOtpController = async (req, res) => {
    try {
        const { otp } = req.data;
        const otpRecord = req.otpRecord;
        await updateOtpAttempts(otpRecord);
        await verifyOtp(otp, otpRecord.otpHash);
        await verifyOtpService(otpRecord);
        return res.status(200).json({
            success: true,
            message: "OTP verified successfully",
            userId: req.userId
        });
    } catch (error) {
        logger.error("OTP verification failed", { error: error.message });
        if (error.message === "Invalid OTP") {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP"
            });
        }
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }
        return res.status(500).json({
            success: false,
            message: "Failed to verify OTP",
            error: error.message
        });
    }
};

const setNewPasswordAfterVerification = async (req, res) => {
    try {
        const { newPassword } = req.body;
        const userId = req.user._id;
        await setNewPassword(userId, newPassword);
        return res.status(200).json({
            success: true,
            message: "Password updated successfully"
        });
    } catch (error) {
        logger.error("Password update failed", { error: error.message });
        return res.status(500).json({
            success: false,
            message: "Failed to set new password",
            error: error.message
        });
    }
}

const generateNewPasswordController = async (req, res) => {
    try {
        await completePasswordReset(req.otpRecord, req.data.newPassword);
        clearCookies(res);
        return res.status(200).json({
            success: true,
            message: "Password updated successfully"
        });
    } catch (error) {
        logger.error("Password reset failed", { error: error.message });
        return res.status(error.statusCode || 500).json({
            success: false,
            message: "Failed to generate new password",
            error: error.message
        });
    }
}

module.exports = {
    registerUser,
    registerSeller,
    registerAdmin,
    login, logout,
    genNewAccessToken,
    resetPassword, getMe,
    forgotPasswordOtp,
    verifyOtpController,
    setNewPasswordAfterVerification,
    generateNewPasswordController
};