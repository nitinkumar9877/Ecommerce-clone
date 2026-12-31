const test = require("node:test");
const assert = require("node:assert/strict");
const {
    createFingerprint,
    getRequestKey,
    inspectIdempotencyRecord,
    beginIdempotentRequest
} = require("../src/utils/idempotency.utils.js");
const IdempotencyRequestModel = require("../src/model/idempotency-request.model.js");

test("idempotency fingerprints are stable for the same payload", () => {
    const payload = {
        products: [{ productId: "507f1f77bcf86cd799439011", quantity: 2 }],
        shippingAddress: { city: "Test" }
    };
    assert.equal(createFingerprint(payload), createFingerprint(payload));
});

test("idempotency fingerprints differ for different payloads", () => {
    const first = { products: [{ productId: "507f1f77bcf86cd799439011", quantity: 1 }] };
    const second = { products: [{ productId: "507f1f77bcf86cd799439011", quantity: 2 }] };
    assert.notEqual(createFingerprint(first), createFingerprint(second));
});

test("idempotency requests require a valid client key", () => {
    assert.throws(
        () => getRequestKey({ get: () => undefined, body: {} }),
        error => error.statusCode === 400
    );
    const req = {
        get: name => name === "x-idempotency-key" ? "checkout-123" : undefined,
        body: {}
    };
    assert.equal(getRequestKey(req), "checkout-123");
});

test("idempotency accepts the standard Idempotency-Key header", () => {
    const req = {
        get: name => name === "idempotency-key" ? "checkout-standard" : undefined,
        body: {}
    };
    assert.equal(getRequestKey(req), "checkout-standard");
});

test("idempotency key validation rejects unsafe characters", () => {
    const req = {
        get: () => "unsafe key",
        body: {}
    };
    assert.throws(
        () => getRequestKey(req),
        error => error.statusCode === 400
    );
});

test("expired completed records are identified for atomic replacement", async () => {
    const result = await inspectIdempotencyRecord({
        fingerprint: "same",
        status: "COMPLETED",
        requestExpiresAt: new Date(Date.now() - 1000)
    }, "same");
    assert.deepEqual(result, { replaceExpired: true });
});

test("expired reconciliation-required records cannot be reused", async () => {
    await assert.rejects(
        inspectIdempotencyRecord({
            fingerprint: "same",
            status: "REQUIRES_RECONCILIATION",
            requestExpiresAt: new Date(Date.now() - 1000)
        }, "same"),
        error => error.statusCode === 409
    );
});

test("expired in-progress records move to reconciliation and are not TTL-deleted", async () => {
    const originalFindOneAndUpdate = IdempotencyRequestModel.findOneAndUpdate;
    let updateFilter;
    let update;
    IdempotencyRequestModel.findOneAndUpdate = async (filter, updateDocument) => {
        updateFilter = filter;
        update = updateDocument;
        return { status: "REQUIRES_RECONCILIATION" };
    };

    try {
        await assert.rejects(
            inspectIdempotencyRecord({
                _id: "expired-request",
                status: "IN_PROGRESS",
                requestExpiresAt: new Date(Date.now() - 1000)
            }, "same"),
            error => error.code === "IDEMPOTENCY_RECONCILIATION_REQUIRED"
        );
        assert.equal(updateFilter.status, "IN_PROGRESS");
        assert.ok(updateFilter.requestExpiresAt.$lte instanceof Date);
        assert.equal(update.$set.status, "REQUIRES_RECONCILIATION");
        assert.equal(update.$set.leaseExpiresAt, null);
    } finally {
        IdempotencyRequestModel.findOneAndUpdate = originalFindOneAndUpdate;
    }
});

test("only terminal idempotency records use the TTL cleanup field", () => {
    const ttlIndex = IdempotencyRequestModel.schema.indexes().find(
        ([, options]) => options.expireAfterSeconds === 0
    );
    assert.deepEqual(ttlIndex?.[0], { expiresAt: 1 });
    assert.ok(IdempotencyRequestModel.schema.path("requestExpiresAt"));
});

test("duplicate checkout submissions return the original completed result", async () => {
    const result = await inspectIdempotencyRecord({
        fingerprint: "same",
        status: "COMPLETED",
        requestExpiresAt: new Date(Date.now() + 60000),
        response: { success: true, order: "ORD-1" }
    }, "same");
    assert.equal(result.duplicate, true);
    assert.equal(result.response.order, "ORD-1");
});

test("concurrent requests cannot claim an in-progress key", async () => {
    const originalCreate = IdempotencyRequestModel.create;
    const originalFindOne = IdempotencyRequestModel.findOne;
    IdempotencyRequestModel.create = async () => {
        const error = new Error("duplicate");
        error.code = 11000;
        throw error;
    };
    IdempotencyRequestModel.findOne = async () => ({
        fingerprint: "same",
        status: "IN_PROGRESS",
        requestExpiresAt: new Date(Date.now() + 60000),
        leaseExpiresAt: new Date(Date.now() + 60000)
    });

    try {
        const req = {
            get: () => "concurrent-key",
            body: {}
        };
        await Promise.all([
            assert.rejects(
                beginIdempotentRequest({
                    req,
                    customerId: "507f1f77bcf86cd799439011",
                    operation: "create-cod-order",
                    payload: { products: [] }
                }),
                error => error.statusCode === 409
            ),
            assert.rejects(
                beginIdempotentRequest({
                    req,
                    customerId: "507f1f77bcf86cd799439011",
                    operation: "create-cod-order",
                    payload: { products: [] }
                }),
                error => error.statusCode === 409
            )
        ]);
    } finally {
        IdempotencyRequestModel.create = originalCreate;
        IdempotencyRequestModel.findOne = originalFindOne;
    }
});
