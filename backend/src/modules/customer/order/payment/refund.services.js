const configData = require("../../../../config/environment.config");
const PaymentModel = require("../../../../model/payment.model");
const RefundModel = require("../../../../model/refund.model");
const OrderModel = require("../../../../model/orders.model");
const ProductModel = require("../../../../model/product.model");
const stripe = require("../../../../config/stripe.config.js");
const mongoose = require("mongoose");
const crypto = require("crypto");

const refundService = async (user, order) => {
    const session = await mongoose.startSession();
    let refundRecord;
    try {
        await session.withTransaction(async () => {
            // 1. Fetch the latest order from database
            const currentOrder = await OrderModel.findOne({
                _id: order._id,
                user: user._id
            }).session(session);

            if (!currentOrder) {
                const error = new Error("Order not found");
                error.statusCode = 404;
                throw error;
            }

            // 2. Validate order status
            if (currentOrder.orderStatus === "cancelled") {
                const error = new Error("Order is already cancelled");
                error.statusCode = 409;
                throw error;
            }

            const restrictedStatuses = [
                "delivered",
                "out_for_delivery",
                "completed",
                "returned"
            ];

            if (restrictedStatuses.includes(currentOrder.orderStatus)) {
                const error = new Error(
                    "Order cannot be cancelled at this stage"
                );
                error.statusCode = 409;
                throw error;
            }

            // 3. Validate payment status
            if (currentOrder.paymentStatus !== "paid") {
                const error = new Error(
                    "Order payment is not eligible for refund"
                );
                error.statusCode = 409;
                throw error;
            }

            // 4. Validate PaymentIntent
            if (!currentOrder.paymentIntentId) {
                const error = new Error("PaymentIntent ID not found");
                error.statusCode = 409;
                throw error;
            }

            // 5. Validate inventory
            if (currentOrder.inventoryStatus !== "COMMITTED") {
                const error = new Error("Order inventory is not confirmed");
                error.statusCode = 409;
                throw error;
            }

            // 6. Prevent another refund operation
            if (currentOrder.refundStatus !== "NONE") {
                const error = new Error(
                    "Refund has already been requested or processed"
                );
                error.statusCode = 409;
                throw error;
            }

            // 7. Find payment record
            const paymentData = await PaymentModel.findOne({
                order: currentOrder._id,
                user: currentOrder.user
            }).session(session);

            if (!paymentData) {
                const error = new Error("Payment record not found");
                error.statusCode = 404;
                throw error;
            }

            if (paymentData.status !== "SUCCEEDED") {
                const error = new Error(
                    "Payment is not eligible for refund"
                );
                error.statusCode = 409;
                throw error;
            }

            // 8. Calculate refund amount in smallest currency unit
            const amount = Number(currentOrder.totalAmount);

            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                throw new Error("Invalid order refund amount");
            }

            const currency = (paymentData.currency || configData.STRIPE_CURRENCY).toLowerCase();
            const fractionDigits = new Intl.NumberFormat("en", {
                style: "currency",
                currency: currency.toUpperCase()
            }).resolvedOptions().maximumFractionDigits;
            const amountInMinorUnits = Math.round(
                (amount + Number.EPSILON) * (10 ** fractionDigits)
            );

            if (!Number.isSafeInteger(amountInMinorUnits) || amountInMinorUnits <= 0) {
                throw new Error("Invalid refund amount");
            }

            // 9. Generate unique key for this refund operation
            const refundRequestId = crypto.randomUUID();

            const idempotencyKey =
                `refund_${currentOrder._id}_${refundRequestId}`;

            // 10. Atomically claim order for refund
            const claimedOrder = await OrderModel.findOneAndUpdate(
                {
                    _id: currentOrder._id,
                    paymentStatus: "paid",
                    refundStatus: "NONE",
                    orderStatus: { $nin: [
                        "cancelled",
                        "delivered",
                        "out_for_delivery",
                        "completed",
                        "returned"
                    ]}
                },
                {
                    $set: {
                        refundStatus: "REQUESTED"
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!claimedOrder) {
                const error = new Error(
                    "Order is already being processed or cannot be refunded"
                );
                error.statusCode = 409;
                throw error;
            }

            // 11. Create refund record BEFORE calling Stripe
            const [createdRefund] = await RefundModel.create(
                [{
                    order: currentOrder._id,
                    payment: paymentData._id,
                    user: currentOrder.user,
                    paymentIntentId: currentOrder.paymentIntentId,
                    amountMinor: amountInMinorUnits,
                    currency,
                    status: "REQUESTED",
                    reason: "Customer requested order cancellation",
                    idempotencyKey: idempotencyKey,
                    processedAt: null
                }],
                { session }
            );

            refundRecord = createdRefund;
        });

        // PHASE 2: SEND REFUND REQUEST TO STRIPE
        const refundResponse = await stripe.refunds.create(
            {
                payment_intent: refundRecord.paymentIntentId,

                amount: refundRecord.amountMinor,

                reason: "requested_by_customer"
            },
            {
                idempotencyKey: refundRecord.idempotencyKey
            }
        );

        const statusMap = {
            pending: "PENDING",
            succeeded: "SUCCEEDED",
            failed: "FAILED",
            canceled: "CANCELED"
        };
        const refundStatus = statusMap[refundResponse.status];

        if (!refundStatus) {
            throw new Error(
                `Unexpected Stripe refund status: ${refundResponse.status}`
            );
        }

        const cancellationAccepted = ["PENDING", "SUCCEEDED"].includes(refundStatus);
        let updatedRefund;
        await session.withTransaction(async () => {
            updatedRefund = await RefundModel.findOneAndUpdate(
                { _id: refundRecord._id },
                {
                    $set: {
                        stripeRefundId: refundResponse.id,
                        status: refundStatus,
                        failureReason: refundResponse.failure_reason || null,
                        processedAt: refundStatus === "PENDING" ? null : new Date()
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedRefund) {
                throw new Error("Refund record could not be updated");
            }

            const orderUpdate = await OrderModel.findOneAndUpdate(
                {
                    _id: refundRecord.order,
                    refundStatus: "REQUESTED",
                    inventoryStatus: "COMMITTED"
                },
                {
                    $set: {
                        refundStatus: cancellationAccepted ? refundStatus : "NONE",
                        ...(cancellationAccepted && {
                            orderStatus: "cancelled",
                            cancelledAt: new Date(),
                            inventoryStatus: "RELEASED",
                            ...(refundStatus === "SUCCEEDED" && {
                                paymentStatus: "refunded"
                            })
                        })
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!orderUpdate) {
                throw new Error("Order could not be updated after refund processing");
            }

            if (cancellationAccepted) {
                const inventoryResult = await ProductModel.updateOne(
                    { _id: orderUpdate.product },
                    { $inc: { stock: orderUpdate.quantity } },
                    { session }
                );
                if (inventoryResult.matchedCount !== 1) {
                    throw new Error("Could not restore product inventory");
                }
            }
        });

        if (!cancellationAccepted) {
            const error = new Error("Stripe could not process the refund");
            error.statusCode = 502;
            throw error;
        }

        return {
            success: true,
            message: "Refund request processed",
            orderId: refundRecord.order,
            refund: updatedRefund
        };

    } catch (error) {
        throw error;

    } finally {
        await session.endSession();
    }
};

module.exports = { refundService };
