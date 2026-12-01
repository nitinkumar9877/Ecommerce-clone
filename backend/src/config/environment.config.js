const dotenv = require("dotenv")
dotenv.config();


if (!process.env.PORT) {
    throw new Error('Port is not define in the environment varibale');
}
if(!process.env.NODE_ENV){
    throw new Error('NODE_ENV is not define in the environment variable');
}

if(!process.env.JWT_REFRESH_SECRET){
    throw new Error('JWT_REFRESH_SECRET is not define in the environment variable');
}
if(!process.env.JWT_ACCESS_SECRET){
    throw new Error ('JWT_ACCESS_SECRET is new define in the environment variable');
}

if(!process.env.MONGODBURL){
    throw new Error('MONGODBURL is not define in the environment variable');
}

const configData = {
    PORT: process.env.PORT,
    NODE_ENV:process.env.NODE_ENV,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,    
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
    MONGO_URI: process.env.MONGODBURL
}
module.exports = configData;