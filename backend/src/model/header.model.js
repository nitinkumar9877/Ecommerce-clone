const mongoose = require("mongoose");
const headerSchema = new mongoose.Schema({
    logo:{
        url: {
            type: String,
            required: true
        },
        fileId: {
            type: String,
            required: true
        }
    },
    
    navLinks:{
        type: Array,
        required:true,
    },
    authLinks:{
        type: Array,
        required:true,
    }    
})

const HeaderModel = mongoose.model("Header", headerSchema);
module.exports = HeaderModel;