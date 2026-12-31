const test = require("node:test");
const assert = require("node:assert/strict");
const { createCodOrderSchema } = require("../src/modules/customer/order/order.validation.js");

const validOrder = {
    shippingAddress: {
        name: "Test User",
        phoneNum: "9876543210",
        addressLine: "123 Test Street",
        city: "Test City",
        state: "Test State",
        pincode: "123456",
        country: "India"
    }
};

test("order validation rejects duplicate product IDs", () => {
    const productId = "507f1f77bcf86cd799439011";
    const result = createCodOrderSchema.safeParse({
        ...validOrder,
        products: [
            { productId, quantity: 1 },
            { productId, quantity: 2 }
        ]
    });
    assert.equal(result.success, false);
});

test("order validation rejects zero quantity", () => {
    const result = createCodOrderSchema.safeParse({
        ...validOrder,
        products: [{
            productId: "507f1f77bcf86cd799439011",
            quantity: 0
        }]
    });
    assert.equal(result.success, false);
});
