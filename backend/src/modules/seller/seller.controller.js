const { findSeller } = require("./seller.services.js")
const getSellerById = async (req, res) => {
    try {
        if (!req.params.id) {
            throw new Error("Seller id is require");
        }
        const seller = await findSeller(req.params.id)
        return res.status(200).json({
            success: true,
            message: "Seller account fetch successfull",
            seller
        })
    } catch (error) {
        return res.status(
            error.message === "Seller id is require" ? 400 : error.message === "Fail to fetch seller Account" ? 404 : 500
        ).json({
            success: false,
            message: "Fail to fetch Seller accounts",
            error: error.message
        })
    }
}
const getApprovedSeller = async (req, res) => {
    try {

        if (!req.params.id) {
            throw new Error("Seller id is require");
        }
        const seller = await findSeller(req.params.id)
        if (!seller.isApproved || !seller.isActive) {
            throw new Error("fail to fetch seller details...!")
        }
        return res.status(200).json({
            success: true,
            message: "Seller account fetch successfull",
            seller
        })
    } catch (error) {
        return res.status(
            error.message === "Seller id is require" ? 400 : error.message === "Fail to fetch seller Account" || error.message === "fail to fetch seller details...!" ? 404 : 500
        ).json({
            success: false,
            message: "Fail to fetch Seller accounts",
            error: error.message
        })

    }
}
module.exports = { getSellerById, getApprovedSeller }