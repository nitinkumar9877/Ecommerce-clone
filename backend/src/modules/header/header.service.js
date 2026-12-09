const HeaderModel = require("../../model/header.model");
const imagekitConfig = require("../../config/imagekit.config");
const { uploadImageToImageKit } = require("../../utils/imagekit.utils");

const headerCreateService = async (req, res) => {
    try {
        const { searchPlaceholder, registerLabel, navLinks, authLinks } = req.validatedHeader;
        const existingHeader = await HeaderModel.findOne({ singletonKey: "main" });
        let logo = existingHeader?.logo;

        if (req.file) {
            const uploadedLogo = await uploadImageToImageKit(req.file.buffer, req.file.originalname, "/header");
            logo = {
                url: uploadedLogo.url,
                fileId: uploadedLogo.fileId,
            };
        }
        if (!logo) {
            throw new Error("Logo image is required");
        }
        const header = await HeaderModel.findOneAndUpdate(
            { singletonKey: "main" },
            { singletonKey: "main", searchPlaceholder, registerLabel, navLinks, authLinks, logo },
            { new: true, upsert: true }
        );
        if (req.file && existingHeader?.logo?.fileId && existingHeader.logo.fileId !== logo.fileId) {
            await imagekitConfig.deleteFile(existingHeader.logo.fileId).catch(() => undefined);
        }
        return header;
    } catch (error) {
        throw error;
    }
};

const headerGetService = async (req, res) => {
    try {
        const header = await HeaderModel.findOne({});
        return header;
    } catch (error) {
        throw error;
    }
};

module.exports = { headerCreateService, headerGetService }