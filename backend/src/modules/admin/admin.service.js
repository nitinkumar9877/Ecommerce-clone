const userModel = require("../../model/user.model");

const getSellerAccount = async (id) => {
    try {
        const seller = await userModel.findById(id); // Assuming you have a UserModel with a role field
        if (!seller || seller.role !== "seller") {
            throw new Error("Seller not found");
        }
        return seller;
    } catch (error) {
        throw error;
    }
};

const setIsApproved = async (seller) => {
    if (!seller) {
        throw new Error("Seller not found");
    }
    seller.isApproved = !seller.isApproved; // Toggle the approval status
    await seller.save();
    return seller;
};
    

module.exports = { getSellerAccount ,setIsApproved};