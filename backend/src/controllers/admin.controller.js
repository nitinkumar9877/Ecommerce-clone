
const sallerApprovedFromAdmin = async (req, res) => {
    const user = req.user;
    if (user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to access this resource"
        })
    }
    const { sellerId } = req.body;
    try {
        const sallerUser = await userModel.findById(sellerId);
        if (!sallerUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        console.log("saller role : ", sallerUser.role);
        console.log("sallerUser : ", sallerUser);

        if (sallerUser.role !== "seller") {
            return res.status(400).json({
                success: false,
                message: "This user is not a seller"
            });
        };
        const isApproved = sallerUser.isApproved;
        if (isApproved) {
            const updatedUser = await userModel.findByIdAndUpdate(sallerUser._id, { isApproved: false }, { new: true });

            return res.status(400).json({
                success: false,
                message: "Saller Account is already approved, so now it is unapproved",
                data: updatedUser
            });
        } else {
            const updatedUser = await userModel.findByIdAndUpdate(sallerUser, { isApproved: true }, { new: true });

            return res.status(200).json({
                success: true,
                message: "Saller Account is now approved",
                data: updatedUser
            });
        }
    } catch (error) {
        printCatchError(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            result: error.message
        });
    }
}

module.exports = { sallerApprovedFromAdmin };