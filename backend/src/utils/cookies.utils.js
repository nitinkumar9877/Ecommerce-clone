const jwt = require("jsonwebtoken");

const configData = require("../config/environment.config.js");
const { printCatchError } = require("./errors.utils.js");
const isProduction = configData.NODE_ENV === "production";
const generateToken = (payload) => {
    try {
        const accessToken = jwt.sign(payload, configData.JWT_ACCESS_SECRET, { expiresIn: '15m' });
        const refreshToken = jwt.sign(payload, configData.JWT_REFRESH_SECRET, { expiresIn: '7d' });
        return { accessToken, refreshToken }
    } catch (error) {
        printCatchError(error);
        return null;
    };
};

const setAccesstoken = (res, accessToken) => {
    res.cookie("AccessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 15 * 60 * 1000
    });
}

const setRefreshToken = (res, refreshToken) => {
    res.cookie("RefreshToken", refreshToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })
}

const setDeviceId = (res, deviceId) => {
    res.cookie("deviceId", deviceId, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
        path: "/api/auth",
        maxAge: 365 * 24 * 60 * 60 * 1000,
    })
}

const clearCookies = (res) => {
    res.clearCookie("AccessToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
    });
    res.clearCookie("RefreshToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
    });
    res.clearCookie("deviceId", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
        path: "/api/auth",
    });
};

module.exports = { generateToken, setAccesstoken, setRefreshToken, setDeviceId, clearCookies }