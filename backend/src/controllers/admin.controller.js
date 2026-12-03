const CategoryModel = require("../model/Category.model");
const userModel = require("../model/user.model");
const { printCatchError } = require("../utils/errors.utils");

const sellerApprovedFromAdmin = async (req, res) => {
    const user = req.user;
    if (user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to access this resource"
        })
    }
    const sellerId = req.params.id;

    try {
        const sellerUser = await userModel.findById(sellerId);
        if (!sellerUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        console.log("seller role : ", sellerUser.role);
        console.log("sellerUser : ", sellerUser);

        if (sellerUser.role !== "seller") {
            return res.status(400).json({
                success: false,
                message: "This user is not a seller"
            });
        };
        const isApproved = sellerUser.isApproved;
        if (isApproved) {
            const updatedUser = await userModel.findByIdAndUpdate(sellerUser._id, { isApproved: false }, { new: true });

            return res.status(400).json({
                success: false,
                message: "seller Account is already approved, so now it is unapproved",
                data: updatedUser
            });
        } else {
            const updatedUser = await userModel.findByIdAndUpdate(sellerUser, { isApproved: true }, { new: true });

            return res.status(200).json({
                success: true,
                message: "seller Account is now approved",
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

const getAllsellers = async (req, res) => {
    const adminUser = req.user;
    if (adminUser.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Only Admin have access to get all seller accounts details"
        })
    }
    try {
        const sellersAccount = await userModel.find({ role: "seller" });
        if (!sellersAccount) {
            return res.status(400).json({
                success: false,
                message: "no account fetch"
            })
        }
        return res.status(200).json({
            success: true,
            sellers: sellersAccount
        })
    } catch (error) {
        printCatchError(error);
        return res.status(400).json({
            success: false,
            message: "Error during fetching data",
            error: error.message
        })
    }
}

const getAllUsers = async (req, res) => {
    const adminUser = req.user;
    if (adminUser.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Only Admin have access to get all seller accounts details"
        })
    }
    try {
        const customerAccount = await userModel.find({ role: "customer" });
        if (!customerAccount) {
            return res.status(400).json({
                success: false,
                message: "no account fetch"
            })
        }
        return res.status(200).json({
            success: true,
            customer: customerAccount
        })
    } catch (error) {
        printCatchError(error);
        return res.status(400).json({
            success: false,
            message: "Error during fetching data",
            error: error.message
        })
    }
}

const generateNewCategory = async (req, res) => {
    const adminUser = req.user;
    if (adminUser.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "You are not an Admin"
        });
    };
    const { categoryType, description } = req.body;
    if (!categoryType) {
        return res.status(400).json({
            success: false,
            message: "Please provide Category"
        });
    };
    try {
        const response = await CategoryModel.create({
            categoryType: categoryType.trim(),
            description
        });
        if (!response) {
            return res.status(400).json({
                success: false,
                message: "fail to create category"
            });
        };
        return res.status(200).json({
            success: true,
            message: "New Category create successfully",
            category: response
        })
    } catch (error) {
        printCatchError(error);
        return res.status(400).json({
            success: false,
            message: "fail to create category",
            error: error.message
        })
    }
}

const isApproveCategory = async (req, res) => {
    const admin = req.user;
    if (admin.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "You can't access the page"
        })
    };
    const categoryId = req.params.id;
    if (!categoryId) {
        return res.status(400).json({
            success: false,
            message: "Please provide the category id"
        });
    };
    const category = await CategoryModel.findById(categoryId);
    if (category.isApprove) {
        const response = await CategoryModel.findByIdAndUpdate(categoryId, { isApprove: false }, { new: true });
        if (!response) {
            return res.status(400).json({
                success: false,
                message: "not able to update the approve"
            })
        }
        return res.status(200).json({
            success: true,
            message: "Category is already approved, so now it is unapproved ",
            category: response
        })
    } else {
        const response = await CategoryModel.findByIdAndUpdate(categoryId, { isApprove: true }, { new: true });
        if (!response) {
            return res.status(400).json({
                success: false,
                message: "not able to update the approve"
            })
        }
        return res.status(200).json({
            success: true,
            message: "Category is approved ",
            category: response
        })
    }
}

module.exports = { sellerApprovedFromAdmin, getAllsellers, getAllUsers, generateNewCategory, isApproveCategory };