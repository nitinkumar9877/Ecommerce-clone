const mongoose = require("mongoose");
const configData = require("../config/environment.config.js");
const logger = require("../utils/logger.js");

const connectDb = async () =>{
    try{
        await mongoose.connect(configData.MONGO_URI);
        logger.info("MongoDB connected successfully");
    } catch(error){
        logger.error("MongoDB connection failed", { error: error.message });
        throw error;
    }
}
module.exports = connectDb;