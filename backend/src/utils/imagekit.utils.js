// upload image to imagekit
const imagekitConfig = require("../config/imagekit.config");

const uploadImageToImageKit = async (fileBuffer, fileName, folder) => {
    try {
        const uploadedImage = await imagekitConfig.upload({
            file: fileBuffer,
            fileName: `${Date.now()}-${fileName}`,
            folder: folder,
        });
        return {
            url: uploadedImage.url,
            fileId: uploadedImage.fileId,
        };
    } catch (error) {
        throw new Error("Failed to upload image to ImageKit");
    }
};

const deleteImageFromImageKit = async (fileId) => {
    try {
        await imagekitConfig.deleteFile(fileId);
    } catch (error) {
        throw new Error("Failed to delete image from ImageKit");
    }
};

module.exports = { uploadImageToImageKit, deleteImageFromImageKit };