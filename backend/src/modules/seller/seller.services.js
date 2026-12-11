const userModel = require("../../model/user.model")

const findSeller = async (sellerId) => {
    const seller = await userModel.findById(sellerId);
    if (!seller || seller.role !== "seller") {
        throw new Error("Fail to fetch seller Account");
    }
    return seller;
}

module.exports = { findSeller }