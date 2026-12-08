const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { printCatchError } = require("../utils/errors.utils.js")
const userModel = require("../model/user.model.js");
const { generateToken, setAccesstoken, setRefreshToken } = require("../utils/cookies.utils.js");
const TokenModel = require("../model/token.model.js");
const configData = require("../config/environment.config.js");

const forgetPassword = async (req, res) => {           // not complete these controller function 
    // Implementation for forget password logic
    const { userId, password } = req.body;

    if (!password || password.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password is missing or password must be atleast 8 character long"
        })
    };
    const salt = await bcrypt.genSalt(12);
    const hashPassword = await bcrypt.hash(password, salt);
    try {
        const updatedUserPassword = await userModel.findByIdAndUpdate(user._id, { password: hashPassword }, { new: true });
        if (!updatedUserPassword) {
            return res.status(500).json({
                success: false,
                message: "Fail to update password"
            })
        };
        return res.status(200).json({
            success: true,
            message: "Password updated successfully"
        });
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            result: error.message
        })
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
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            result: error.message
        });
    }
};

module.exports = { forgetPassword, getMe };