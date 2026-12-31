const nonCancellableStatuses = new Set([
    'cancelled',
    'out_for_delivery',
    'delivered',
    'completed',
    'returned',
]);

export function canCancelCustomerOrder(order) {
    if (!order) return false;

    const status = String(order.orderStatus || 'placed').toLowerCase();
    if (nonCancellableStatuses.has(status)) return false;

    const paymentMethod = String(order.paymentMethod || '').toUpperCase();
    const paymentStatus = String(order.paymentStatus || '').toLowerCase();
    const inventoryStatus = String(order.inventoryStatus || '').toUpperCase();

    if (paymentMethod === 'COD') {
        return paymentStatus !== 'paid'
            && ['COMMITTED', 'RESERVED'].includes(inventoryStatus);
    }

    if (paymentMethod === 'STRIPE') {
        const refundStatus = String(order.refundStatus || 'NONE').toUpperCase();
        return paymentStatus === 'paid'
            && Boolean(order.paymentIntentId)
            && inventoryStatus === 'COMMITTED'
            && !['REQUESTED', 'PENDING'].includes(refundStatus);
    }

    return false;
}
