const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { printCatchError } = require("../utils/errors.utils.js")
const userModel = require("../model/user.model.js");
const { generateToken, setAccesstoken, setRefreshToken } = require("../utils/cookies.utils.js");
const TokenModel = require("../model/token.model.js");
const configData = require("../config/environment.config.js");

const registerUserAccount = async (req, res) => {
    let userDatainDb = false;
    try {
        const { username, name, email, password, phoneNum } = req.data;
        const salt = await bcrypt.genSalt(12);
        const hashPasswod = await bcrypt.hash(password, salt);
        const user = await userModel.create({
            name: name,
            username: username,
            email: email,
            password: hashPasswod,
            phoneNum: phoneNum,
            role: "customer",
            isActive: true,
            isApproved: true
        })
        userDatainDb = true;
        const token = await generateToken({ userid: user._id, role: user.role })
        console.log("Token : ", token);
        if (!token) {
            await userModel.findByIdAndDelete(user._id);
            return res.status(500).json({
                success: false,
                message: "Fail to generate Tokens"
            });
        };

        const { accessToken, refreshToken } = token;
        await setAccesstoken(res, accessToken);
        await setRefreshToken(res, refreshToken);
        const sessionId = new mongoose.Types.ObjectId().toString();
        const tokenDoc = await TokenModel.create({
            _id: sessionId,
            userId: user._id,
            refreshToken: refreshToken,
            userAgent: req.headers["user-agent"] || null,
            ipAddress: req.ip || null,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Set expiration date to 7 days from now
        });
        return res.status(200).json({
            success: true,
            message: "Account register Successfully!!!",
            data: tokenDoc._id
        })
    } catch (error) {
        printCatchError(error);
        if (userDatainDb) {
            await userModel.findByIdAndDelete(user._id);
        }
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const registerSallerAccount = async (req, res) => {
    let userDatainDb = false;
    try {
        const { username, name, email, password, phoneNum } = req.data;
        const salt = await bcrypt.genSalt(12);
        const hashPasswod = await bcrypt.hash(password, salt);
        const user = await userModel.create({
            name: name,
            username: username,
            email: email,
            password: hashPasswod,
            phoneNum: phoneNum,
            role: "customer",
            isActive: true,
            isApproved: false
        })
        userDatainDb = true;
        const token = await generateToken({ userid: user._id, role: user.role })
        if (!token) {
            await userModel.findByIdAndDelete(user._id);
            return res.status(500).json({
                success: false,
                message: "Fail to generate Tokens"
            });
        };

        const { accessToken, refreshToken } = token;
        await setAccesstoken(res, accessToken);
        await setRefreshToken(res, refreshToken);
        const sessionId = new mongoose.Types.ObjectId().toString();
        const tokenDoc = await TokenModel.create({
            _id: sessionId,
            userId: user._id,
            refreshToken: refreshToken,
            userAgent: req.headers["user-agent"] || null,
            ipAddress: req.ip || null,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Set expiration date to 7 days from now
        });
        return res.status(200).json({
            success: true,
            message: "Account register Successfully!!!",
            data: tokenDoc._id
        })
    } catch (error) {
        printCatchError(error);
        if (userDatainDb) {
            await userModel.findByIdAndDelete(user._id);
        }
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const loginAccount = async (req, res) => {
    try {
        const { email, password } = req.data;
        const user = await userModel.findOne({ email: email });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid password"
            });
        }
        const token = await generateToken({ userid: user._id, role: user.role })
        if (!token) {
            return res.status(500).json({
                success: false,
                message: "Fail to generate Tokens"
            });
        };
        const { accessToken, refreshToken } = token;
        await setAccesstoken(res, accessToken);
        await setRefreshToken(res, refreshToken);
        const sessionId = new mongoose.Types.ObjectId().toString();
        try {
            const existingToken = await TokenModel.find({ userId: user._id });
            if (existingToken.length > 0) {
                let count = 0;
                for (const obj of existingToken) {
                    if (obj.ipAddress === req.ip && obj.userAgent === req.headers["user-agent"]) {
                        if (count > 0) {
                            await TokenModel.findByIdAndDelete(obj._id);
                            continue;
                        } else {
                            obj.refreshToken = refreshToken;
                            obj.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                            await obj.save();
                        }
                        count++;
                    }
                }
            } else {
                throw new Error("User have no login in these device");
            }
        } catch {
            const tokenDoc = await TokenModel.create({
                _id: sessionId,
                userId: user._id,
                refreshToken: refreshToken,
                userAgent: req.headers["user-agent"] || null,
                ipAddress: req.ip || null,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Set expiration date to 7 days from now
            });
        }
        return res.status(200).json({
            success: true,
            message: "Login Successfully!!!"
        })
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
};

const logoutAccount = async (req, res) => {
    try {
        const userId = req.user._id;
        const userAgent = req.headers["user-agent"] || null;
        const ipAddress = req.ip || null;
        console.log("user id : ", userId);
        console.log("userAgent ", userAgent);
        console.log("ipAddress : ",ipAddress);
        const deletedSession = await TokenModel.findOneAndDelete({ userId, ipAddress, userAgent });

        if (!deletedSession) {
            return res.status(404).json({
                success: false,
                message: "Session not found or already logged out"
            });
        }

        res.clearCookie("AccessToken");
        res.clearCookie("RefreshToken");

        return res.status(200).json({
            success: true,
            message: "Logout successfully!"
        });
    } catch (error) {
        printCatchError(error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const genNewAccessToken = async (req, res) => {
    try {
        const userRefreshToken = req.cookies.RefreshToken;
        if (!userRefreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token not found"
            });
        };
        const decoded = jwt.verify(userRefreshToken, configData.JWT_REFRESH_SECRET);
        if (!decoded) {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token"
            });
        };

        const user = await userModel.findById(decoded.userid);

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Refresh token is not a valid token because no user found with this...!"
            })
        }

        const token = await generateToken({ userid: decoded.userid, role: decoded.role });

        if (!token) {
            await userModel.findByIdAndDelete(user._id);
            return res.status(500).json({
                success: false,
                message: "Fail to generate Tokens"
            });
        };

        const { accessToken, refreshToken } = token;

        if (!accessToken || !refreshToken) {
            return res.status(500).json({
                success: false,
                message: "Fail to generate Tokens"
            });
        };
        await setAccesstoken(res, accessToken);
        await setRefreshToken(res, refreshToken);
        const tokenArray = await TokenModel.find({ userId: decoded.userid });
        console.log("tokenArray : ", tokenArray);
        let count = 0;
        for (const tokenDoc of tokenArray) {
            if (tokenDoc.ipAddress === req.ip && tokenDoc.userAgent === req.headers["user-agent"]) {
                if (count > 0) {
                    await TokenModel.findByIdAndDelete(tokenDoc._id);
                    continue;
                } else {
                    tokenDoc.refreshToken = refreshToken;
                    tokenDoc.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                    await tokenDoc.save();
                    count++;
                }
            }
        };
        return res.status(200).json({
            success: true,
            message: "New access token generated successfully!!!"
        })

    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
};

const forgetPassword = async (req, res) => {
    const user = req.user;

}

module.exports = { registerUserAccount, registerSallerAccount, loginAccount, logoutAccount, genNewAccessToken }