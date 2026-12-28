const PAYMENT_METHODS = Object.freeze({
    COD: "COD",
    STRIPE: "stripe"
});

const PAYMENT_STATUSES = Object.freeze({
    PENDING: "pending"
});

module.exports = { PAYMENT_METHODS, PAYMENT_STATUSES };