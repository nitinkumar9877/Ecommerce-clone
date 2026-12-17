const crypto = require("crypto");

const getRequestId = () => {
    const requestId = crypto.randomUUID();
    return requestId;
};


module.exports = {
    getRequestId,
    // verifyRequestId
};