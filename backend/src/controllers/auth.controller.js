const bcrypt = require("bcrypt");
const { printCatchError } = require("../utils/errors.utils.js")
const userModel = require("../model/user.model.js");
const { generateToken, setAccesstoken, setRefreshToken } = require("../utils/cookies.utils.js");
const registerAccount = async (req, res) => {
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
        return res.status(200).json({
            success: true,
            message: "Account register Successfully!!!"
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

module.exports = { registerAccount }