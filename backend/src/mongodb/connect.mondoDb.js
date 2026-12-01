const mongoose = require("mongoose");
const configData = require("../config/environment.config.js");

const connectDb = async () =>{
    try{
        await mongoose.connect(configData.MONGO_URI);
        console.log("MongoDB connected successfully");
    } catch(error){
        console.error("Error connecting to MongoDB:", error);
    }
}
module.exports = connectDb;