const { createBannerService, bannerImage } = require("./banner.services");

const createBanner = async (req, res) => {
  try {
    const newBanner = await bannerImage(req.file);
    const {url, fileId} = newBanner;
    await createBannerService(req, res, url, fileId);
    res.status(201).json({ message: "Banner created successfully", banner: newBanner });
  } catch (error) {
    console.error("Error creating banner:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = { createBanner };