const mongoose = require("mongoose");
const crypto = require("node:crypto");
const configData = require("../../../../config/environment.config.js");
const stripe = require("../../../../config/stripe.config.js");
const PaymentModel = require("../../../../model/payment.model.js");
const RefundModel = require("../../../../model/refund.model.js");
const OrderModel = require("../../../../model/orders.model.js");
const ProductModel = require("../../../../model/product.model.js");
const StripeWebhookEventModel = require("../../../../model/stripe-webhook-event.model.js");
const AppError = require("../../../../utils/app-error.js");
const { toMinorUnits } = require("../../../../utils/currency.utils.js");

const activeRefundStatuses = ["REQUESTED", "PENDING"];
const terminalRefundStatuses = ["SUCCEEDED", "FAILED", "CANCELED"];

const mapStripeRefundStatus = (status) => ({
    pending: "PENDING",
    succeeded: "SUCCEEDED",
    failed: "FAILED",
    canceled: "CANCELED"
})[status] || null;

const findOrderAndPayment = async (refund, session) => {
    const order = await OrderModel.findById(refund.order).session(session);
    const payment = await PaymentModel.findById(refund.payment).session(session);
    if (!order || !payment) {
        throw new Error("Refund payment or order record is missing");
    }
    return { order, payment };
};

const applyStripeRefundResult = async (refundId, stripeRefund, session) => {
    const status = mapStripeRefundStatus(stripeRefund.status);
    if (!status) {
        throw new Error("Stripe returned an unsupported refund status");
    }

    const refund = await RefundModel.findById(refundId).session(session);
    if (!refund) throw new Error("Refund record not found");
    if (terminalRefundStatuses.includes(refund.status)) return refund;

    if (status === "PENDING") {
        const pendingRefund = await RefundModel.findOneAndUpdate(
            { _id: refund._id, status: { $in: activeRefundStatuses } },
            {
                $set: {
                    status: "PENDING",
                    stripeRefundId: stripeRefund.id || refund.stripeRefundId,
                    failureReason: null,
                    reconciliationReason: null
                }
            },
            { new: true, session }
        );
        if (!pendingRefund) throw new Error("Refund status changed during processing");
        await OrderModel.updateOne(
            { _id: refund.order, refundStatus: { $in: activeRefundStatuses } },
            { $set: { refundStatus: "PENDING" } },
            { session }
        );
        return pendingRefund;
    }

    const { order, payment } = await findOrderAndPayment(refund, session);
    const currency = (payment.currency || refund.currency || configData.STRIPE_CURRENCY).toLowerCase();
    const isSuccessful = status === "SUCCEEDED";
    const newOrderRefundedAmount = (order.refundedAmountMinor || 0) +
        (isSuccessful ? refund.amountMinor : 0);
    const orderAmountMinor = toMinorUnits(order.totalAmount, currency);
    const orderFullyRefunded = newOrderRefundedAmount >= orderAmountMinor;
    const paymentRefundedAmount = (payment.refundedAmountMinor || 0) +
        (isSuccessful ? refund.amountMinor : 0);
    const paymentPendingAmount = payment.refundPendingAmountMinor || 0;
    const orderPendingAmount = order.refundPendingAmountMinor || 0;
    const paymentAmountMinor = toMinorUnits(payment.amount, currency);
    const nextPaymentStatus = paymentRefundedAmount >= paymentAmountMinor
        ? "REFUNDED"
        : paymentRefundedAmount > 0
            ? "PARTIALLY_REFUNDED"
            : "SUCCEEDED";

    const updatedRefund = await RefundModel.findOneAndUpdate(
        { _id: refund._id, status: { $in: activeRefundStatuses } },
        {
            $set: {
                status,
                stripeRefundId: stripeRefund.id || refund.stripeRefundId,
                failureReason: isSuccessful ? null : stripeRefund.failure_reason || status,
                reconciliationReason: null,
                processedAt: new Date()
            }
        },
        { new: true, session }
    );
    if (!updatedRefund) throw new Error("Refund status changed during processing");

    if (
        (paymentPendingAmount > 0 && paymentPendingAmount < refund.amountMinor) ||
        (orderPendingAmount > 0 && orderPendingAmount < refund.amountMinor)
    ) {
        throw new Error("Refund pending balance is inconsistent");
    }

    const paymentUpdate = await PaymentModel.findOneAndUpdate(
        {
            _id: payment._id,
            $expr: {
                $eq: [
                    { $ifNull: ["$refundPendingAmountMinor", 0] },
                    paymentPendingAmount
                ]
            }
        },
        {
            $set: {
                refundPendingAmountMinor: paymentPendingAmount === 0
                    ? 0
                    : paymentPendingAmount - refund.amountMinor,
                status: nextPaymentStatus
            },
            ...(isSuccessful && { $inc: { refundedAmountMinor: refund.amountMinor } })
        },
        { new: true, session }
    );
    if (!paymentUpdate) throw new Error("Payment refund balance could not be updated");

    const orderUpdateSet = { refundStatus: status === "CANCELED" ? "FAILED" : status };
    const isCancellationRefund = isSuccessful && refund.cancelOrder && orderFullyRefunded;
    if (isSuccessful && orderFullyRefunded) {
        orderUpdateSet.paymentStatus = "refunded";
    }
    if (isCancellationRefund) {
        orderUpdateSet.orderStatus = "cancelled";
        orderUpdateSet.cancelledAt = new Date();
        orderUpdateSet.inventoryStatus = "RELEASED";
    }

    const orderUpdate = await OrderModel.findOneAndUpdate(
        {
            _id: order._id,
            refundStatus: { $in: activeRefundStatuses },
            $expr: {
                $eq: [
                    { $ifNull: ["$refundPendingAmountMinor", 0] },
                    orderPendingAmount
                ]
            },
            ...(isCancellationRefund && { inventoryStatus: "COMMITTED" })
        },
        {
            $inc: {
                ...(isSuccessful && { refundedAmountMinor: refund.amountMinor })
            },
            $set: {
                ...orderUpdateSet,
                refundPendingAmountMinor: orderPendingAmount === 0
                    ? 0
                    : orderPendingAmount - refund.amountMinor
            }
        },
        { new: true, session }
    );
    if (!orderUpdate) throw new Error("Order refund balance could not be updated");

    if (isCancellationRefund) {
        const inventoryUpdate = await ProductModel.updateOne(
            { _id: orderUpdate.product },
            { $inc: { stock: orderUpdate.quantity } },
            { session }
        );
        if (inventoryUpdate.matchedCount !== 1) {
            throw new Error("Could not restore product inventory after refund");
        }
    }
    return updatedRefund;
};

const persistStripeRefundResult = async (refundId, stripeRefund) => {
    const session = await mongoose.startSession();
    let updatedRefund;
    try {
        await session.withTransaction(async () => {
            updatedRefund = await applyStripeRefundResult(refundId, stripeRefund, session);
        });
        return updatedRefund;
    } finally {
        await session.endSession();
    }
};

const isDefinitiveStripeFailure = (error) => (
    ["StripeInvalidRequestError", "StripeAuthenticationError", "StripePermissionError"].includes(error.name) ||
    (Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 429)
);

const submitStripeRefund = async (refund) => {
    try {
        const stripeRefund = await stripe.refunds.create(
            {
                payment_intent: refund.paymentIntentId,
                amount: refund.amountMinor,
                reason: "requested_by_customer",
                metadata: { refundRecordId: refund._id.toString() }
            },
            { idempotencyKey: refund.idempotencyKey }
        );
        return persistStripeRefundResult(refund._id, stripeRefund);
    } catch (error) {
        if (isDefinitiveStripeFailure(error)) {
            await persistStripeRefundResult(refund._id, {
                status: "failed",
                failure_reason: "Stripe rejected the refund request"
            });
            throw new AppError("Stripe could not process the refund", 502, "REFUND_FAILED");
        }

        await RefundModel.updateOne(
            { _id: refund._id, status: "REQUESTED" },
            { $set: { reconciliationReason: "Stripe refund outcome is uncertain; reconcile using the stored idempotency key" } }
        );
        return {
            _id: refund._id,
            status: "REQUESTED",
            reconciliationRequired: true
        };
    }
};

const refundService = async (user, order, options = {}) => {
    const userId = user?._id || user?.id;
    const session = await mongoose.startSession();
    let refund;
    let willCancelOrder = false;
    try {
        await session.withTransaction(async () => {
            const currentOrder = await OrderModel.findById(order._id).session(session);
            if (!currentOrder) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
            const isOwner = String(currentOrder.user) === String(userId);
            if (!isOwner && user?.role !== "admin") {
                throw new AppError("You are not allowed to refund this order", 403, "ORDER_FORBIDDEN");
            }
            if (currentOrder.paymentMethod !== "stripe" || currentOrder.paymentStatus !== "paid") {
                throw new AppError("Only successfully paid Stripe orders can be refunded", 409, "PAYMENT_NOT_REFUNDABLE");
            }
            if (
                ["cancelled", "delivered", "out_for_delivery", "completed", "returned"].includes(currentOrder.orderStatus) ||
                currentOrder.inventoryStatus !== "COMMITTED"
            ) {
                throw new AppError("Order cannot be refunded at this stage", 409, "ORDER_NOT_REFUNDABLE");
            }
            if (activeRefundStatuses.includes(currentOrder.refundStatus)) {
                throw new AppError("A refund is already pending for this order", 409, "REFUND_IN_PROGRESS");
            }

            const payment = await PaymentModel.findOne({
                order: currentOrder._id,
                user: currentOrder.user,
                status: { $in: ["SUCCEEDED", "PARTIALLY_REFUNDED"] }
            }).session(session);
            if (!payment) {
                throw new AppError("Successful payment record not found", 409, "PAYMENT_NOT_REFUNDABLE");
            }
            const currency = (payment.currency || configData.STRIPE_CURRENCY).toLowerCase();
            const paymentIntentId = payment.paymentIntentId || currentOrder.paymentIntentId;
            if (!paymentIntentId) {
                throw new AppError("PaymentIntent ID not found", 409, "PAYMENT_INTENT_MISSING");
            }

            const orderAmountMinor = toMinorUnits(currentOrder.totalAmount, currency);
            const orderRemaining = orderAmountMinor -
                (currentOrder.refundedAmountMinor || 0) -
                (currentOrder.refundPendingAmountMinor || 0);
            const amountMinor = options.amountMinor ?? orderRemaining;
            if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > orderRemaining) {
                throw new AppError("Refund amount exceeds the refundable order balance", 400, "INVALID_REFUND_AMOUNT");
            }
            if (options.cancelOrder && amountMinor !== orderRemaining) {
                throw new AppError("Order cancellation requires refunding the remaining order balance", 400, "FULL_REFUND_REQUIRED");
            }
            if (amountMinor === orderRemaining && options.cancelOrder === false) {
                throw new AppError("A full refund must use the order cancellation flow", 400, "CANCELLATION_REQUIRED");
            }
            willCancelOrder = amountMinor === orderRemaining;

            const paymentAmountMinor = toMinorUnits(payment.amount, currency);
            const paymentUpdate = await PaymentModel.findOneAndUpdate(
                {
                    _id: payment._id,
                    status: { $in: ["SUCCEEDED", "PARTIALLY_REFUNDED"] },
                    $expr: {
                        $lte: [
                            {
                                $add: [
                                    { $ifNull: ["$refundedAmountMinor", 0] },
                                    { $ifNull: ["$refundPendingAmountMinor", 0] },
                                    amountMinor
                                ]
                            },
                            paymentAmountMinor
                        ]
                    }
                },
                { $inc: { refundPendingAmountMinor: amountMinor } },
                { new: true, session }
            );
            if (!paymentUpdate) {
                throw new AppError("Refund exceeds the remaining payment balance", 409, "PAYMENT_REFUND_LIMIT");
            }

            const orderClaim = await OrderModel.findOneAndUpdate(
                {
                    _id: currentOrder._id,
                    paymentStatus: "paid",
                    inventoryStatus: "COMMITTED",
                    refundStatus: { $in: ["NONE", "SUCCEEDED", "FAILED"] },
                    $expr: {
                        $eq: [
                            { $ifNull: ["$refundPendingAmountMinor", 0] },
                            currentOrder.refundPendingAmountMinor || 0
                        ]
                    }
                },
                {
                    $inc: { refundPendingAmountMinor: amountMinor },
                    $set: { refundStatus: "REQUESTED" }
                },
                { new: true, session }
            );
            if (!orderClaim) {
                throw new AppError("Order is already being refunded", 409, "REFUND_IN_PROGRESS");
            }

            [refund] = await RefundModel.create([{
                order: currentOrder._id,
                payment: payment._id,
                user: currentOrder.user,
                paymentIntentId,
                amountMinor,
                currency,
                status: "REQUESTED",
                cancelOrder: willCancelOrder,
                reason: options.reason || "Customer requested a refund",
                idempotencyKey: `refund_${crypto.randomUUID()}`
            }], { session });
        });
    } finally {
        await session.endSession();
    }

    const result = await submitStripeRefund(refund);
    if (["FAILED", "CANCELED"].includes(result.status)) {
        throw new AppError("Stripe could not process the refund", 502, "REFUND_FAILED");
    }
    const updatedOrder = await OrderModel.findById(refund.order);
    return {
        success: true,
        pending: ["REQUESTED", "PENDING"].includes(result.status),
        message: ["REQUESTED", "PENDING"].includes(result.status)
            ? "Refund request is pending confirmation"
            : "Refund processed successfully",
        orderId: refund.order,
        order: updatedOrder,
        refund: result
    };
};

const reconcileRefundService = async (refundId) => {
    if (!mongoose.Types.ObjectId.isValid(refundId)) {
        throw new AppError("Invalid refund ID", 400, "INVALID_REFUND_ID");
    }
    const refund = await RefundModel.findById(refundId);
    if (!refund) throw new AppError("Refund not found", 404, "REFUND_NOT_FOUND");
    if (!activeRefundStatuses.includes(refund.status)) {
        return { success: true, pending: false, refund };
    }

    if (refund.stripeRefundId) {
        const retrieved = await stripe.refunds.retrieve(refund.stripeRefundId);
        const updated = await persistStripeRefundResult(refund._id, retrieved);
        return { success: true, pending: updated.status === "PENDING", refund: updated };
    }

    const existing = await stripe.refunds.list({
        payment_intent: refund.paymentIntentId,
        limit: 100
    });
    const matchingRefund = existing.data?.find(
        item => item.metadata?.refundRecordId === refund._id.toString()
    );
    const resolved = matchingRefund
        ? await persistStripeRefundResult(refund._id, matchingRefund)
        : await submitStripeRefund(refund);
    return {
        success: true,
        pending: ["REQUESTED", "PENDING"].includes(resolved.status),
        refund: resolved
    };
};

const markWebhookProcessed = async (event, session) => {
    await StripeWebhookEventModel.findOneAndUpdate(
        { stripeEventId: event.id },
        {
            $set: {
                eventType: event.type,
                status: "PROCESSED",
                processedAt: new Date()
            }
        },
        { upsert: true, new: true, session, setDefaultsOnInsert: true }
    );
};

const handleStripeRefundWebhookService = async (event) => {
    const stripeObjects = event.type === "charge.refunded"
        ? event.data.object.refunds?.data || []
        : [event.data.object];
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            const existing = await StripeWebhookEventModel.findOne({
                stripeEventId: event.id
            }).session(session);
            if (existing?.status === "PROCESSED") return;

            for (const stripeRefund of stripeObjects) {
                const refund = stripeRefund.metadata?.refundRecordId
                    ? await RefundModel.findById(stripeRefund.metadata.refundRecordId).session(session)
                    : await RefundModel.findOne({ stripeRefundId: stripeRefund.id }).session(session);
                if (refund) {
                    await applyStripeRefundResult(refund._id, stripeRefund, session);
                }
            }
            await markWebhookProcessed(event, session);
        });
        return { processed: true };
    } catch (error) {
        if (error.code === 11000) {
            const processed = await StripeWebhookEventModel.findOne({
                stripeEventId: event.id,
                status: "PROCESSED"
            });
            if (processed) return { processed: true, duplicate: true };
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    refundService,
    reconcileRefundService,
    handleStripeRefundWebhookService
};
