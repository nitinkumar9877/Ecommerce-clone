const { headerCreateService, headerGetService } = require("./header.service");

const createOrUpdateHeader = async (req, res) => {
    try {
        const header = await headerCreateService(req, res);
        return res.status(200).json({
            success: true,
            message: "Header updated successfully",
            data: header,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Error updating header",
            error: error.message,
        });
    }
};

const getMyHeader = async (req, res) => {
    try {
        const header = await headerGetService(req, res);
        return res.status(200).json({
            success: true,
            message: "Header fetched successfully",
            data: header,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Error fetching header",
            error: error.message,
        });
    }
};

module.exports = { createOrUpdateHeader, getMyHeader };