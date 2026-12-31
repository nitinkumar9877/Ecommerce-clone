const test = require("node:test");
const assert = require("node:assert/strict");
const PaymentModel = require("../src/model/payment.model.js");
const { getCheckoutPaymentStatus } = require("../src/modules/customer/order/payment/payment.controller.js");

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    }
});

test("checkout status is scoped to the authenticated customer", async () => {
    const originalFindOne = PaymentModel.findOne;
    let query;
    PaymentModel.findOne = (filter) => {
        query = filter;
        return {
            select: async () => ({
                status: "SUCCEEDED",
                paidAt: new Date("2025-01-01T00:00:00.000Z"),
                order: []
            })
        };
    };
    const originalOrderFind = require("../src/model/orders.model.js").find;
    require("../src/model/orders.model.js").find = () => ({
        select: async () => [{ product: "product-1" }]
    });

    try {
        const response = createResponse();
        await getCheckoutPaymentStatus({
            query: { session_id: "cs_test_checkout" },
            user: { id: "customer-1" }
        }, response);

        assert.deepEqual(query, {
            checkoutSessionId: "cs_test_checkout",
            user: "customer-1"
        });
        assert.equal(response.statusCode, 200);
        assert.equal(response.body.paymentStatus, "SUCCEEDED");
        assert.equal(Object.hasOwn(response.body, "failureReason"), false);
        assert.deepEqual(response.body.purchasedProductIds, ["product-1"]);
    } finally {
        PaymentModel.findOne = originalFindOne;
        require("../src/model/orders.model.js").find = originalOrderFind;
    }
});

test("checkout status rejects malformed session IDs before querying", async () => {
    const originalFindOne = PaymentModel.findOne;
    PaymentModel.findOne = () => {
        throw new Error("Database should not be queried");
    };

    try {
        const response = createResponse();
        await getCheckoutPaymentStatus({
            query: { session_id: "not-a-checkout-session" },
            user: { id: "customer-1" }
        }, response);

        assert.equal(response.statusCode, 400);
        assert.equal(response.body.success, false);
    } finally {
        PaymentModel.findOne = originalFindOne;
    }
});
