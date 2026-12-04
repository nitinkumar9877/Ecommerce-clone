const BannerModel = require("../model/banner.model");
const HeaderModel = require("../model/header.model");
const { printCatchError } = require("../utils/errors.utils");

const getHeader = async (req, res) => {
    try {
        const header = await HeaderModel.findOne().sort({ createdAt: -1 });
        if (!header) {
            return res.status(404).json({
                success: false,
                message: "Header not found"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Header fetched successfully",
            header
        });
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }
};

const getBanner = async (req, res) => {
    try {
        // get all banners with status published and sort by createdAt in descending order
        const banner = await BannerModel.find({ status: "published" }).sort({ createdAt: -1 });
        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Banner fetched successfully",
            banner
        });
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }
};

module.exports = { getHeader, getBanner };