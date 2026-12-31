const { createBannerService, getbanners, updateBannerService, updateImage, deleteBannerService } = require("./banner.services");
const mongoose = require("mongoose");
const logger = require("../../utils/logger.js");

const createBanner = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Banner image is required",
            });
        }
        const banner = await createBannerService(req.validatedData, req.file);
        return res.status(201).json({
            success: true,
            message: "Banner created successfully",
            data: banner,
        });
    } catch (error) {
        logger.error("Banner creation failed", { error: error.message });
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
};

const getAllbanners = async (req, res) => {
    try {
        const type = false
        const banners = await getbanners(type);
        return res.status(200).json({
            success: "true",
            message: "banners fetch successfully",
            data: banners
        })
    } catch (error) {
        return res.status(500).json({
            success: "false",
            message: "Fail to fetch data",
            error: error.message
        })
    }
}

const getActivebanners = async (req, res) => {
    try {
        const banners = await getbanners(true);
        return res.status(200).json({
            success: true,
            message: "SuccessFully fetch the banners",
            banners
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
}

const updateBannerContent = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid banner ID",
        });
    }

    try {
        const banner = await updateBannerService(req.params.id, req.validatedData);
        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Banner updated successfully",
            data: banner,
        });
    } catch (error) {
        logger.error("Banner update failed", { error: error.message });
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}

const updateBannerImage = async (req, res) => {
    try {
        const banner = await updateImage(req.banner, req.file);
        return res.status(200).json({
            success: true,
            message: "Banner image updated successfully",
            data: banner,
        })
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: "Internal server error during update image",
            error: error.message
        })
    }
}

const deleteBanner = async (req, res) => {
    try {
        await deleteBannerService(req.banner._id, req.banner.image.fileId);
        return res.status(200).json({
            success: true,
            message: "Banner delete successfully"
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error during delete the banner",
            error: error.message
        })
    }
}

module.exports = { createBanner, getAllbanners, updateBannerContent, getActivebanners, updateBannerImage, deleteBanner };