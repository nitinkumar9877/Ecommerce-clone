const mongoose = require("mongoose");
const userModel = require("../../model/user.model.js");
const { generateToken, setAccesstoken, setRefreshToken } = require("../../utils/cookies.utils.js");
const { hashPasswordGenerate, comparePassword } = require("../../utils/password.utils.js");
const TokenModel = require("../../model/token.model.js");
const { AUTH_MESSAGES } = require("./auth.constants.js");
const registerAccount = async (data, role, isApproved) => {
    const { username, name, email, password, phoneNum } = data;
    try {
        const existingEmail = await userModel.findOne({ email });
        if (existingEmail) {
            throw new Error(AUTH_MESSAGES.EMAIL_EXISTS);
        }
        const existingPhone = await userModel.findOne({ phoneNum });
        if (existingPhone) {
            throw new Error(AUTH_MESSAGES.PHONE_EXISTS);
        }
        const hashedPassword = await hashPasswordGenerate(password);
        const user = await userModel.create({ username, name, email, password: hashedPassword, phoneNum, role: role, isActive: true, isApproved: isApproved });
        const { password: _, ...safeUser } = user.toObject();
        return safeUser;
    } catch (error) {
        throw new Error(error);
    }
};

const loginAccount = async (userData) => {
    try {
        const { email, password } = userData;
        const user = await userModel.findOne({ email });
        if (!user) {
            throw new Error(AUTH_MESSAGES.USER_NOT_EXIT);
        }
        const isPasswordSame = await comparePassword(password, user.password);
        if (!isPasswordSame) {
            throw new Error(AUTH_MESSAGES.PASSWORD_ERROR);
        }
        const { password: _, ...safeUser } = user.toObject();
        return safeUser;
    } catch (error) {
        throw new Error(error);

    }
};

const createSession = async (user, req, res) => {
    const deviceId = req.get("x-device-id");
    if (!deviceId) {
        throw new Error("Device ID is required");
    }
    const tokens = await generateToken({
        userid: user._id,
        role: user.role,
    });
    if (!tokens?.accessToken || !tokens?.refreshToken) {
        throw new Error("Failed to generate tokens");
    }
    const { accessToken, refreshToken } = tokens;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await TokenModel.findOneAndUpdate(
        { userId: user._id, deviceId },
        {
            $set: {
                refreshToken, // Prefer storing a hash of this value instead.
                expiresAt,
                userAgent: req.get("user-agent") || null,
                ipAddress: req.ip || null,
            },
        },
        {
            upsert: true,
            new: true,
            runValidators: true,
        }
    );
    await setAccesstoken(res, accessToken);
    await setRefreshToken(res, refreshToken);
    return { message: "Session created or replaced" };
};

const logoutAccount = async (user, req, res) => {
    const deviceId = req.get("x-device-id");
    if (!deviceId) {
        throw new Error("Device ID is required");
    }
    
    const tokenDoc = await TokenModel.findOne({ userId: user._id, deviceId });

    if (tokenDoc) {
        await TokenModel.deleteOne({ _id: tokenDoc._id });
        res.clearCookie("AccessToken");
        res.clearCookie("RefreshToken");
        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });
    } else {
        throw new Error("User has no login in this device");
    }
}

module.exports = { registerAccount, createSession, loginAccount, logoutAccount }