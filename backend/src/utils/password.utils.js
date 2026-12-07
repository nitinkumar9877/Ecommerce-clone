const bcrypt = require("bcrypt");
const hashPasswordGenerate = async (password) => {
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);
    return hashedPassword;
};

const comparePassword = async (userPassword, hashedPassword) => {
    const isPasswordMatch = await bcrypt.compare(userPassword, hashedPassword);
    return isPasswordMatch;
};

module.exports = { hashPasswordGenerate, comparePassword };