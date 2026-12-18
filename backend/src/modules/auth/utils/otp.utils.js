const crypto = require('crypto');
const bcrypt = require('bcrypt');

const generateOtp = (length = 6) => {
    const otp = crypto.randomInt(0, Math.pow(10, length)).toString().padStart(length, '0');
    return otp;
};

const hashOtp = (otp) => {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(otp, salt);
    return hash;
};

const verifyOtp = (otp, hashedOtp) => {
    const isMatch = bcrypt.compareSync(otp, hashedOtp);
    if (!isMatch) {
        throw new Error("Invalid OTP");
    }
    return isMatch;
};

module.exports = { generateOtp, hashOtp, verifyOtp };