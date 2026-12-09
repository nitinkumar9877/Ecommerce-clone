const { uploadImageToImageKit } = require("../../utils/imagekit.utils");

const bannerImage = async (file) => {
    try {
        if (!file) {
            throw new Error("Banner image is required");
        }
        const uploadedBanner = await uploadImageToImageKit(file.buffer, file.originalname, "/banner");
        return {
            url: uploadedBanner.url,
            fileId: uploadedBanner.fileId,
        };
    } catch (error) {
        throw error;
    }
};
const createBannerService = async (req, res, url, fileId) => {
    try {
        // count if banner size is greater than 5 then throw error
        const bannerCount = await BannerModel.countDocuments();
        if (bannerCount > 5) {
            
            throw new Error("Banner limit exceeded. Maximum 5 banners allowed.");
        }
        const newBanner = await BannerModel.create({
            title: req.validatedData.title,
            description: req.validatedData.description,
            image: {
                url: url,
                fileId: fileId,
            },
            buttonText: req.validatedData.buttonText,
            buttonLink: req.validatedData.buttonLink,
            status: req.validatedData.status
        });
        return newBanner._id;
    } catch (error) {
        throw Error;
    };
};

module.exports = { createBannerService, bannerImage };