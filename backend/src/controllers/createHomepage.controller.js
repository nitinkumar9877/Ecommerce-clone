const imagekitConfig = require("../config/imagekit.config");
const BannerModel = require("../model/banner.model");
const HeaderModel = require("../model/header.model");
const { printCatchError } = require("../utils/errors.utils");

const parseLinks = (value) => {
    if (Array.isArray(value)) {
        return value;
    }
    if (typeof value !== "string") {
        return null;
    }

    try {
        const links = JSON.parse(value);
        return Array.isArray(links) ? links : null;
    } catch {
        return null;
    }
};

const createHeader = async (req, res) => {
    const adminUser = req.user;
    if (adminUser.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Only Admin have access to create header"
        })
    }
    const navLinks = parseLinks(req.body.navLinks);
    const authLinks = parseLinks(req.body.authLinks);
    if (!navLinks || !authLinks) {
        return res.status(400).json({
            success: false,
            message: "navLinks and authLinks must be valid JSON arrays"
        })
    }

    const logo = req.file;
    if (!logo) {
        return res.status(400).json({
            success: false,
            message: "logo image is required"
        });
    }
    try {
        const uploadedLogo = await imagekitConfig.upload({
            file: logo.buffer,
            fileName: `${Date.now()}-${logo.originalname}`,
            folder: "/header"
        });
        // check if header already exists, if yes then update the old one, if not then create new one
        const existingHeader = await HeaderModel.findOne();
        if (existingHeader) {
            existingHeader.navLinks = navLinks;
            existingHeader.authLinks = authLinks;
            existingHeader.logo = {
                url: uploadedLogo.url,
                fileId: uploadedLogo.fileId
            };
            await existingHeader.save();
            return res.status(200).json({
                success: true,
                message: "header updated successfully",
                header: existingHeader
            })
        }

        const newHeader = new HeaderModel({
            navLinks, authLinks,
            logo: {
                url: uploadedLogo.url,
                fileId: uploadedLogo.fileId
            }
        });

        await newHeader.save();

        return res.status(201).json({
            success: true,
            message: "header created successfully",
            header: newHeader
        })
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }
};

const createBanner = async (req, res) => {
    const adminUser = req.user;
    if (adminUser.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Only Admin have access to create banner"
        })
    }
    const { title, description, buttonText, buttonLink, status } = req.body;
    const image = req.file;
    if (!image) {
        return res.status(400).json({
            success: false,
            message: "image is required"
        });
    }
    try {
        const uploadedImage = await imagekitConfig.upload({
            file: image.buffer,
            fileName: `${Date.now()}-${image.originalname}`,
            folder: "/banners"
        });

        const newBanner = new BannerModel({
            title,
            description,
            image: {
                url: uploadedImage.url,
                fileId: uploadedImage.fileId
            },
            buttonText,
            buttonLink,
            status
        });
        await newBanner.save();
        return res.status(201).json({
            success: true,
            message: "banner created successfully",
            banner: newBanner
        })
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: 'internal server error',
            error: error.message
        });
    }
}

module.exports = { createHeader, createBanner };