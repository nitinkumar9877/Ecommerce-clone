require("dotenv").config();

const mongoose = require("mongoose");
const IdempotencyRequestModel = require("../src/model/idempotency-request.model.js");
const logger = require("../src/utils/logger.js");

const mongoUri = process.env.MONGODBURL;
if (!mongoUri) {
    throw new Error("MONGODBURL is required to run the idempotency expiry migration");
}

const migrate = async () => {
    await mongoose.connect(mongoUri);
    const collection = IdempotencyRequestModel.collection;
    const result = await collection.updateMany(
        {
            requestExpiresAt: { $exists: false },
            expiresAt: { $type: "date" }
        },
        [
            {
                $set: {
                    requestExpiresAt: "$expiresAt",
                    expiresAt: {
                        $cond: [
                            { $in: ["$status", ["IN_PROGRESS", "REQUIRES_RECONCILIATION"]] },
                            null,
                            "$expiresAt"
                        ]
                    }
                }
            }
        ]
    );
    await IdempotencyRequestModel.createIndexes();
    logger.info("Idempotency expiry migration completed", {
        modifiedCount: result.modifiedCount
    });
};

migrate()
    .catch(error => {
        logger.error("Idempotency expiry migration failed", { error: error.message });
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
