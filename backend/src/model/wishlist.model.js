const mongoose = require("mongoose");
const wishlistSchema = mongoose.Schema({
    product:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'Product',
        require:true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref:'User',
        require:true        
    }
}, {timestamp:true});

const WishlistModel = mongoose.model("Wishlist",wishlistSchema);
module.exports = WishlistModel;