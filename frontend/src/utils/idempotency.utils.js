const memoryKeys = new Map();
const storagePrefix = 'shopsphere-checkout-idempotency:';

const createKey = () => {
    const cryptoApi = globalThis.crypto;
    if (typeof cryptoApi?.randomUUID === 'function') {
        return cryptoApi.randomUUID();
    }
    if (typeof cryptoApi?.getRandomValues !== 'function') {
        throw new Error('Secure checkout request keys are unavailable in this browser.');
    }
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
};

const createFingerprint = async (operation, payload) => {
    const serialized = JSON.stringify({ operation, payload });
    const cryptoApi = globalThis.crypto;
    if (typeof cryptoApi?.subtle?.digest === 'function') {
        const digest = await cryptoApi.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(serialized),
        );
        return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    }
    return null;
};

export async function getCheckoutIdempotencyKey(operation, payload) {
    const fingerprint = await createFingerprint(operation, payload);
    if (fingerprint) {
        const storageKey = `${storagePrefix}${operation}:${fingerprint}`;
        try {
            const existingKey = window.sessionStorage.getItem(storageKey);
            if (existingKey) return existingKey;
            const key = createKey();
            window.sessionStorage.setItem(storageKey, key);
            return key;
        } catch {
            const key = memoryKeys.get(storageKey) || createKey();
            memoryKeys.set(storageKey, key);
            return key;
        }
    }

    const memoryKey = `${operation}:${JSON.stringify(payload)}`;
    if (!memoryKeys.has(memoryKey)) memoryKeys.set(memoryKey, createKey());
    return memoryKeys.get(memoryKey);
}

export async function clearCheckoutIdempotencyKey(operation, payload, key) {
    const fingerprint = await createFingerprint(operation, payload);
    if (fingerprint) {
        const storageKey = `${storagePrefix}${operation}:${fingerprint}`;
        try {
            if (window.sessionStorage.getItem(storageKey) === key) {
                window.sessionStorage.removeItem(storageKey);
            }
        } catch {
            if (memoryKeys.get(storageKey) === key) memoryKeys.delete(storageKey);
        }
        return;
    }

    const memoryKey = `${operation}:${JSON.stringify(payload)}`;
    if (memoryKeys.get(memoryKey) === key) memoryKeys.delete(memoryKey);
}

export function clearCheckoutIdempotencyKeyByValue(operation, key) {
    if (!key) return;
    const operationPrefix = `${storagePrefix}${operation}:`;
    try {
        for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
            const storageKey = window.sessionStorage.key(index);
            if (
                storageKey?.startsWith(operationPrefix) &&
                window.sessionStorage.getItem(storageKey) === key
            ) {
                window.sessionStorage.removeItem(storageKey);
            }
        }
    } catch {
        // The in-memory key can still be cleared when browser storage is unavailable.
    }

    for (const [memoryKey, storedKey] of memoryKeys.entries()) {
        if (
            (memoryKey.startsWith(`${operation}:`) || memoryKey.startsWith(operationPrefix)) &&
            storedKey === key
        ) {
            memoryKeys.delete(memoryKey);
        }
    }
}
