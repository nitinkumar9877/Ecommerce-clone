const { uploadImageToImageKit, deleteImageFromImageKit } = require("../../utils/imagekit.utils");
const BannerModel = require("../../model/banner.model");
const logger = require("../../utils/logger.js");

const bannerImageUpload = async (file) => {
    if (!file) {
        const error = new Error("Banner image is required");
        error.statusCode = 400;
        throw error;
    }

    return await uploadImageToImageKit(file.buffer, file.originalname, "/banner");
};

const bannerImageDelete = async (fileId) => {
    if (!fileId) {
        const error = new Error("FileId is required");
        error.statusCode = 400;
        throw error;
    }
    return await deleteImageFromImageKit(fileId);
}

const createBannerService = async (data, file) => {
    let uploadedImage;
    try {
        uploadedImage = await bannerImageUpload(file);
        return await BannerModel.create({
            ...data,
            image: uploadedImage,
        });
    } catch (error) {
        if (uploadedImage?.fileId) {
            try {
                await bannerImageDelete(uploadedImage.fileId);
            } catch (cleanupError) {
                logger.error("Banner image cleanup failed", { error: cleanupError.message });
            }
        }
        throw error;
    }
};

const getbanners = async (filter) => {
    try {
        let banners
        if (filter) {
            banners = BannerModel.find({ status: "published" });
        } else {
            banners = BannerModel.find({});
        }
        return banners
    } catch (error) {
        throw error;
    }
}

const updateBannerService = async (bannerId, data) => {
    return BannerModel.findByIdAndUpdate(bannerId, data, {
        new: true,
        runValidators: true,
    });
};

const updateImage = async (banner, file) => {
    const fileId = banner.image.fileId;
    const upload = await bannerImageUpload(file);
    const updatedBanner = await BannerModel.findByIdAndUpdate(banner._id, {
        image: upload,
    }, {
        new: true,
        runValidators: true,
    });
    await bannerImageDelete(fileId);
    return updatedBanner;
}

const deleteBannerService = async (bannerId, fileId) => {
    try {
        await BannerModel.findByIdAndDelete(bannerId);
        await bannerImageDelete(fileId);
    } catch (error) {
        throw error
    }
}

module.exports = { createBannerService, getbanners, updateBannerService, updateImage, deleteBannerService };