const configData = require("./src/config/environment.config.js");
const app = require("./src/app.js");
const connectDb = require("./src/mongodb/connect.mondoDb.js")
const startServer = async () => {
    try {
        await connectDb();
        app.listen(configData.PORT, () => {
            console.log("Server is running on port " + configData.PORT);
        });
    } catch (error) {
        console.error("Error starting the server:", error.message);
        process.exit(1);
    }
};

startServer();