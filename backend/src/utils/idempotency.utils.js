const crypto = require("node:crypto");
const IdempotencyRequestModel = require("../model/idempotency-request.model.js");
const AppError = require("./app-error.js");

const createFingerprint = (value) => crypto
    .createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");

const getRequestKey = (req) => {
    const headerKey = req.get("x-idempotency-key") ||
        req.get("idempotency-key");
    const bodyKey = req.body?.idempotencyKey;
    const requestKey = headerKey || bodyKey;
    if (typeof requestKey !== "string" ||
        !/^[A-Za-z0-9._~-]{1,128}$/.test(requestKey)) {
        throw new AppError(
            "A valid idempotency key is required",
            400,
            "IDEMPOTENCY_KEY_REQUIRED"
        );
    }
    return requestKey;
};

const inspectIdempotencyRecord = async (record, fingerprint) => {
    if (!record) return null;
    if (record.requestExpiresAt && record.requestExpiresAt <= new Date()) {
        if (record.status === "COMPLETED" || record.status === "FAILED") {
            return { replaceExpired: true };
        }
        if (record.status === "IN_PROGRESS") {
            await IdempotencyRequestModel.findOneAndUpdate(
                {
                    _id: record._id,
                    status: "IN_PROGRESS",
                    requestExpiresAt: { $lte: new Date() }
                },
                {
                    $set: {
                        status: "REQUIRES_RECONCILIATION",
                        reconciliationReason: "Idempotency retention expired while request was unresolved",
                        leaseExpiresAt: null
                    }
                },
                { new: true }
            );
        }
        throw new AppError(
            "The original request is expired and requires reconciliation",
            409,
            "IDEMPOTENCY_RECONCILIATION_REQUIRED"
        );
    }
    if (record.fingerprint !== fingerprint) {
        throw new AppError(
            "Idempotency key was already used with different request data",
            409,
            "IDEMPOTENCY_PAYLOAD_MISMATCH"
        );
    }
    if (record.status === "COMPLETED") {
        return { duplicate: true, response: record.response };
    }
    if (record.status === "IN_PROGRESS") {
        if (record.leaseExpiresAt && record.leaseExpiresAt <= new Date()) {
            const reconciled = await IdempotencyRequestModel.findOneAndUpdate(
                {
                    _id: record._id,
                    status: "IN_PROGRESS",
                    leaseExpiresAt: { $lte: new Date() }
                },
                {
                    $set: {
                        status: "REQUIRES_RECONCILIATION",
                        reconciliationReason: "Original request lease expired"
                    }
                },
                { new: true }
            );
            if (reconciled) {
                throw new AppError(
                    "The original request requires reconciliation",
                    409,
                    "IDEMPOTENCY_RECONCILIATION_REQUIRED"
                );
            }
        }
        throw new AppError(
            "A duplicate request is currently in progress",
            409,
            "IDEMPOTENCY_IN_PROGRESS"
        );
    }
    if (record.status === "REQUIRES_RECONCILIATION") {
        throw new AppError(
            "The original request requires reconciliation",
            409,
            "IDEMPOTENCY_RECONCILIATION_REQUIRED"
        );
    }
    return null;
};

const beginIdempotentRequest = async ({ req, customerId, operation, payload }) => {
    const fingerprint = createFingerprint(payload);
    const requestKey = getRequestKey(req);
    const filter = { customerId, operation, requestKey };
    const requestExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    try {
        const record = await IdempotencyRequestModel.create({
            ...filter,
            fingerprint,
            status: "IN_PROGRESS",
            response: null,
            reconciliationReason: null,
            leaseExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
            expiresAt: null,
            requestExpiresAt
        });
        return { record, duplicate: false, fingerprint, requestKey };
    } catch (error) {
        if (error.code !== 11000) throw error;
        const record = await IdempotencyRequestModel.findOne(filter);
        const duplicate = await inspectIdempotencyRecord(record, fingerprint);
        if (duplicate?.duplicate) return duplicate;

        if (duplicate?.replaceExpired) {
            const replacementRecord = await IdempotencyRequestModel.findOneAndUpdate(
                {
                    ...filter,
                    status: { $in: ["COMPLETED", "FAILED"] },
                    requestExpiresAt: { $lte: new Date() }
                },
                {
                    $set: {
                        fingerprint,
                        status: "IN_PROGRESS",
                        response: null,
                        reconciliationReason: null,
                        leaseExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
                        expiresAt: null,
                        requestExpiresAt
                    }
                },
                { new: true }
            );
            if (!replacementRecord) {
                throw new AppError(
                    "Idempotency request cannot be claimed safely",
                    409,
                    "IDEMPOTENCY_IN_PROGRESS"
                );
            }
            return { record: replacementRecord, duplicate: false, fingerprint, requestKey };
        }

        const retryRecord = await IdempotencyRequestModel.findOneAndUpdate(
            { ...filter, status: "FAILED", fingerprint },
            {
                $set: {
                    status: "IN_PROGRESS",
                    response: null,
                    reconciliationReason: null,
                    leaseExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
                    expiresAt: null,
                    requestExpiresAt
                }
            },
            { new: true }
        );
        if (!retryRecord) {
            const conflict = new Error("Idempotency request is in progress");
            conflict.statusCode = 409;
            throw conflict;
        }
        return { record: retryRecord, duplicate: false, fingerprint, requestKey };
    }
};

const completeIdempotentRequest = async (record, response) => {
    if (!record?._id) return;
    await IdempotencyRequestModel.findOneAndUpdate(
        { _id: record._id, status: "IN_PROGRESS" },
        {
            $set: {
                status: "COMPLETED",
                response,
                reconciliationReason: null,
                leaseExpiresAt: null,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
            }
        }
    );
};

const failIdempotentRequest = async (record) => {
    if (!record?._id) return;
    await IdempotencyRequestModel.findOneAndUpdate(
        { _id: record._id, status: "IN_PROGRESS" },
        {
            $set: {
                status: "FAILED",
                response: null,
                leaseExpiresAt: null,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
            }
        }
    );
};

const reconcileIdempotentRequest = async (record, reason) => {
    if (!record?._id) return;
    await IdempotencyRequestModel.findOneAndUpdate(
        { _id: record._id, status: "IN_PROGRESS" },
        {
            $set: {
                status: "REQUIRES_RECONCILIATION",
                reconciliationReason: reason,
                leaseExpiresAt: null
            }
        }
    );
};

module.exports = {
    createFingerprint,
    getRequestKey,
    inspectIdempotencyRecord,
    beginIdempotentRequest,
    completeIdempotentRequest,
    failIdempotentRequest,
    reconcileIdempotentRequest
};
