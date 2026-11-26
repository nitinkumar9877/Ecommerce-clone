const configData = require("./src/config/environment.config.js");
const app = require("./src/app.js");

app.listen(configData.PORT, () => {
    console.log("Server is running on port " + configData.PORT);
});