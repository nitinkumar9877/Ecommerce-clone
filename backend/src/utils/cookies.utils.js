const jwt = require("jsonwebtoken");
const configData = require("../config/environment.config.js");
const isProduction = configData.NODE_ENV === "production";
const refreshCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

const deviceCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "strict",
    path: "/",
    maxAge: 365 * 24 * 60 * 60 * 1000,
};

const generateToken = (payload) => {
    const accessToken = jwt.sign(
        { ...payload, tokenType: "access" },
        configData.JWT_ACCESS_SECRET,
        { expiresIn: "15m", algorithm: "HS256" }
    );

    const refreshToken = jwt.sign(
        { ...payload, tokenType: "refresh" },
        configData.JWT_REFRESH_SECRET,
        { expiresIn: "7d", algorithm: "HS256" }
    );

    return { accessToken, refreshToken };
};

const setRefreshToken = (res, refreshToken) => {
    res.cookie(
        "RefreshToken",
        refreshToken,
        refreshCookieOptions
    );
};

const setDeviceId = (res, deviceId) => {
    res.cookie(
        "deviceId",
        deviceId,
        deviceCookieOptions
    );
};

const clearCookies = (res) => {
    res.clearCookie("RefreshToken", {
        httpOnly: refreshCookieOptions.httpOnly,
        secure: refreshCookieOptions.secure,
        sameSite: refreshCookieOptions.sameSite,
        path: refreshCookieOptions.path,
    });

    res.clearCookie("deviceId", {
        httpOnly: deviceCookieOptions.httpOnly,
        secure: deviceCookieOptions.secure,
        sameSite: deviceCookieOptions.sameSite,
        path: deviceCookieOptions.path,
    });
};

module.exports = {
    generateToken,
    setRefreshToken,
    setDeviceId,
    clearCookies,
};
