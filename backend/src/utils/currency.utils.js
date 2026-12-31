const toMinorUnits = (amount, currency) => {
    if (!Number.isFinite(amount) || typeof currency !== "string" || !currency) {
        throw new TypeError("A valid amount and currency are required");
    }

    const fractionDigits = new Intl.NumberFormat("en", {
        style: "currency",
        currency: currency.toUpperCase()
    }).resolvedOptions().maximumFractionDigits;
    const minorUnits = Math.round((amount + Number.EPSILON) * (10 ** fractionDigits));
    if (!Number.isSafeInteger(minorUnits)) {
        throw new RangeError("Amount is outside the supported currency range");
    }
    return minorUnits;
};

module.exports = { toMinorUnits };
