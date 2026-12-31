const test = require("node:test");
const assert = require("node:assert/strict");
const OrderModel = require("../src/model/orders.model.js");
const ProductModel = require("../src/model/product.model.js");
const { releaseReservedOrders } = require("../src/modules/customer/order/order.services.js");

test("releasing an unpaid Stripe reservation marks payment failed, not refunded", async () => {
    const originalFindOneAndUpdate = OrderModel.findOneAndUpdate;
    const originalUpdateOne = ProductModel.updateOne;
    let orderUpdate;
    let inventoryUpdate;

    OrderModel.findOneAndUpdate = async (filter, update) => {
        orderUpdate = { filter, update };
        return { _id: "order-id", product: "product-id", quantity: 2 };
    };
    ProductModel.updateOne = async (filter, update) => {
        inventoryUpdate = { filter, update };
        return { matchedCount: 1 };
    };

    try {
        await releaseReservedOrders([
            { _id: "order-id", product: "product-id", quantity: 2 }
        ], {});

        assert.equal(orderUpdate.update.$set.paymentStatus, "failed");
        assert.equal(orderUpdate.update.$set.inventoryStatus, "RELEASED");
        assert.equal(inventoryUpdate.update.$inc.stock, 2);
    } finally {
        OrderModel.findOneAndUpdate = originalFindOneAndUpdate;
        ProductModel.updateOne = originalUpdateOne;
    }
});
