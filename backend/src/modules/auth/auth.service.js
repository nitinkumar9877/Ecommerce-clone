const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const crypto = require("node:crypto");
const userModel = require("../../model/user.model.js");
const { generateToken,
    setAccesstoken,
    setRefreshToken,
    setDeviceId,
    clearCookies } = require("../../utils/cookies.utils.js");

const { hashPasswordGenerate, comparePassword } = require("../../utils/password.utils.js");
const TokenModel = require("../../model/token.model.js");
const { AUTH_MESSAGES } = require("./auth.constants.js");
const { sendOtpEmail } = require("./utils/email.utils.js");
const { generateOtp, hashOtp } = require("./utils/otp.utils.js");
const PasswordForgetModel = require("../../model/password-reset.model.js");
const { getRequestId } = require("./utils/requestId.utils.js");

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
        throw error;
    }
};

const loginAccount = async (userData) => {
    try {
        const { email, password } = userData;
        const user = await userModel.findOne({ email });
        if (!user) {
            throw new Error(AUTH_MESSAGES.USER_NOT_EXIT);
        }
        if (!user.isActive) {
            throw new Error(AUTH_MESSAGES.USER_NOT_EXIT);
        }
        const isPasswordSame = await comparePassword(password, user.password);
        if (!isPasswordSame) {
            throw new Error(AUTH_MESSAGES.PASSWORD_ERROR);
        }
        const { password: _, ...safeUser } = user.toObject();
        return safeUser;
    } catch (error) {
        throw error;
    }
};

const ensureDeviceIdCookie = (res, req) => {
    const existingDeviceId = req.cookies?.deviceId;
    if (existingDeviceId) {
        return existingDeviceId;
    }
    const deviceId = randomUUID();
    setDeviceId(res, deviceId);
    return deviceId;
};

const createSession = async (user, req, res, deviceId) => {
    const tokens = await generateToken({
        userid: user._id,
        role: user.role,
        deviceId
    });

    if (!tokens?.accessToken || !tokens?.refreshToken) {
        throw new Error("Failed to generate tokens");
    }
    const { accessToken, refreshToken } = tokens;

    const refreshTokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const rotatedRefreshToken = req.cookies?.RefreshToken;
    const previousRefreshHash = rotatedRefreshToken
        ? crypto.createHash("sha256").update(rotatedRefreshToken).digest("hex")
        : null;

    const sessionFilter = previousRefreshHash
        ? {
            userId: user._id,
            deviceId,
            refreshTokenHash: previousRefreshHash,
            expiresAt: { $gt: new Date() }
        }
        : { userId: user._id, deviceId };

    let session;
    if (req.refreshSessionValidated) {
        session = await TokenModel.findOneAndUpdate(
            sessionFilter,
            {
                $set: {
                    refreshTokenHash,
                    expiresAt,
                    userAgent: req.get("user-agent") || null,
                    ipAddress: req.ip || null,
                },
            },
            {
                upsert: false,
                new: true,
                runValidators: true,
            }
        );
    } else {
        session = await TokenModel.findOneAndUpdate(
            { userId: user._id, deviceId },
            {
                $set: {
                    refreshTokenHash,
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
    }
    if (!session) {
        throw new Error("Refresh session could not be rotated");
    }

    // await setAccesstoken(res, accessToken);
    await setRefreshToken(res, refreshToken);
    return accessToken;
};

const logoutAccount = async (user, req, res) => {
    const deviceId = req.cookies.deviceId;
    if (!deviceId) {
        throw new Error("Device ID is required");
    }

    const tokenDoc = await TokenModel.findOne({ userId: user._id, deviceId });
    if (tokenDoc) {
        await TokenModel.deleteOne({ _id: tokenDoc._id });
        await clearCookies(res);
        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });
    } else {
        throw new Error("User has no login in this device");
    }
}

const compaireOldAndUserPassword = async (userId, oldPassword) => {
    const user = await userModel.findById(userId);
    const isSame = await comparePassword(oldPassword, user.password);
    return isSame;
}

const setNewPassword = async (userId, newPassword, session) => {
    const hashPassword = await hashPasswordGenerate(newPassword);
    const updateOptions = { new: true, runValidators: true };
    if (session) {
        updateOptions.session = session;
    }
    const user = await userModel.findByIdAndUpdate(
        userId,
        { password: hashPassword },
        updateOptions
    );
    if (!user) {
        throw new Error("User not found");
    }
    return true;
};

const changePasswordAndRevokeSessions = async (userId, newPassword) => {
    const databaseSession = await mongoose.startSession();
    try {
        await databaseSession.withTransaction(async () => {
            await setNewPassword(userId, newPassword, databaseSession);
            await TokenModel.deleteMany(
                { userId },
                { session: databaseSession }
            );
        });
        return true;
    } finally {
        await databaseSession.endSession();
    }
};

const generateAndSendOtp = async (req, res) => {
    try {
        const user = req.user;
        const email = user.email;
        const username = user.username;
        const otp = generateOtp();
        await sendOtpEmail({
            to: email,
            otp,
            username
        });
        return otp;
    } catch (error) {
        throw error;
    }
};

const saveOtpInDb = async (req, res, otp, deviceId) => {
    try {
        const user = req.user;
        const otpHash = hashOtp(otp);
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // OTP valid for 5 minutes
        const deviceToken = deviceId;
        const deviceType = req.headers['user-agent'] || 'unknown';
        const deviceIP = req.ip || 'unknown';
        const requestId = getRequestId();
        const now = new Date();
        const resendAvailableAt = new Date(now.getTime() + 60 * 1000);
        const savedRequest = await PasswordForgetModel.findOneAndUpdate(
            {
                userId: user._id,
                deviceToken,
                $or: [
                    { resendAvailableAt: null },
                    { resendAvailableAt: { $lte: now } }
                ]
            },
            {
                $set: {
                    method: "otp",
                    otpHash,
                    expiresAt,
                    resetRequestId: requestId,
                    attempts: 0,
                    isOtpVerified: false,
                    consumedAt: null,
                    resendAvailableAt,
                    deliveryStatus: "PENDING",
                    deviceType,
                    deviceIP,
                },
            },
            {
                upsert: true,
                returnDocument: "after",
                runValidators: true,
            }
        );
        if (!savedRequest || !savedRequest.resetRequestId) {
            const error = new Error("Failed to persist OTP request");
            error.statusCode = 500;
            throw error;
        }
        return requestId;
    } catch (error) {
        if (error.code === 11000) {
            const cooldownError = new Error("Please wait before requesting another OTP");
            cooldownError.statusCode = 429;
            throw cooldownError;
        }
        throw error;
    }
};

const updateOtpAttempts = async (otpRecord) => {
    const updatedOtp = await PasswordForgetModel.findOneAndUpdate(
        {
            _id: otpRecord._id,
            attempts: { $lt: 5 },
            isOtpVerified: false,
            consumedAt: null,
            expiresAt: { $gt: new Date() }
        },
        { $inc: { attempts: 1 } },
        { new: true }
    );
    if (!updatedOtp) {
        const error = new Error("Maximum OTP attempts exceeded");
        error.statusCode = 429;
        throw error;
    }
    return updatedOtp;
};

const verifyOtpService = async (otpRecord) => {
    const verifiedOtp = await PasswordForgetModel.findOneAndUpdate(
        {
            _id: otpRecord._id,
            isOtpVerified: false,
            consumedAt: null,
            attempts: { $lte: 5 },
            expiresAt: { $gt: new Date() }
        },
        { $set: { isOtpVerified: true } },
        { new: true }
    );
    if (!verifiedOtp) {
        const error = new Error("OTP is expired or has already been verified");
        error.statusCode = 400;
        throw error;
    }
};

const completePasswordReset = async (otpRecord, newPassword) => {
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            await setNewPassword(otpRecord.userId, newPassword, session);

            const consumedOtp = await PasswordForgetModel.findOneAndUpdate(
                {
                    _id: otpRecord._id,
                    resetRequestId: otpRecord.resetRequestId,
                    userId: otpRecord.userId,
                    method: "otp",
                    isOtpVerified: true,
                    consumedAt: null,
                    expiresAt: { $gt: new Date() }
                },
                { $set: { consumedAt: new Date() } },
                { new: true, session }
            );
            if (!consumedOtp) {
                const error = new Error("OTP request is expired, consumed, or unverified");
                error.statusCode = 400;
                throw error;
            }

            await TokenModel.deleteMany({ userId: otpRecord.userId }, { session });
        });
        return true;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    registerAccount,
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
};