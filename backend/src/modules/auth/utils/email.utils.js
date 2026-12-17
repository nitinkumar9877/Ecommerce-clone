const nodemailer = require("nodemailer");
const ejs = require("ejs");
const path = require("path");
const configData = require("../../../config/environment.config");
const transporter = nodemailer.createTransport({
    host: configData.EMAIL_HOST,
    port: Number(configData.EMAIL_PORT),
    secure: Number(configData.EMAIL_PORT) === 465,
    auth: {
        user: configData.EMAIL_USER,
        pass: configData.EMAIL_PASSWORD,
    },
});

const sendOtpEmail = async ({
    to,
    subject = "OTP Verification - Ecommerce Clone",
    otp,
    username,
    appName = configData.APP_NAME || "Ecommerce Clone",
    expiryMinutes = 5,
}) => {
    const html = await ejs.renderFile(
        path.join(__dirname, "../../../../view/otpEmailSend.ejs"),
        {
            appName,
            username,
            otp,
            expiryMinutes,
        }
    );
    console.log("Sending OTP email to:", to);
    return await transporter.sendMail({
        from: configData.EMAIL_FROM,
        to,
        subject: subject || `OTP Verification - ${appName}`,
        html,
    });
};

module.exports = { sendOtpEmail };
