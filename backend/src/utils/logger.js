const REDACTED = "[REDACTED]";
const sensitiveKeys = [
    "password",
    "otp",
    "authorization",
    "cookie",
    "refreshtoken",
    "accesstoken",
    "jwt",
    "jwtsecret",
    "card",
    "paymentcard",
    "payment_card",
    "clientsecret",
    "secret"
];

const normalizeKey = (key) => String(key)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const isSensitiveKey = (key) => {
    const normalized = normalizeKey(key);
    return sensitiveKeys.includes(normalized) ||
        normalized.includes("password") ||
        normalized.includes("otp") ||
        normalized.endsWith("refreshtoken") ||
        normalized.endsWith("accesstoken") ||
        normalized.endsWith("jwtsecret") ||
        normalized.includes("paymentcard") ||
        normalized.includes("cardnumber") ||
        normalized.includes("clientsecret");
};

const redact = (value) => {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(redact);
    return Object.fromEntries(
        Object.entries(value).map(([key, nestedValue]) => [
            key,
            isSensitiveKey(key)
                ? REDACTED
                : redact(nestedValue)
        ])
    );
};

const write = (level, message, context = {}) => {
    const entry = {
        level,
        message,
        timestamp: new Date().toISOString(),
        ...redact(context)
    };
    const output = JSON.stringify(entry);
    if (level === "error") {
        process.stderr.write(`${output}\n`);
    } else {
        process.stdout.write(`${output}\n`);
    }
};

module.exports = {
    redact,
    info: (message, context) => write("info", message, context),
    warn: (message, context) => write("warn", message, context),
    error: (message, context) => write("error", message, context)
};
