import { describe, expect, it } from 'vitest';
import {
    clearCheckoutIdempotencyKey,
    clearCheckoutIdempotencyKeyByValue,
    getCheckoutIdempotencyKey,
} from '../src/utils/idempotency.utils';

describe('checkout idempotency keys', () => {
    it('reuses a key for the same attempt and rotates it after completion', async () => {
        const order = {
            products: [{ productId: 'product-1', quantity: 1 }],
            shippingAddress: { city: 'Test' },
        };
        const key = await getCheckoutIdempotencyKey('cod', order);

        expect(await getCheckoutIdempotencyKey('cod', order)).toBe(key);
        expect(await getCheckoutIdempotencyKey('stripe', order)).not.toBe(key);

        await clearCheckoutIdempotencyKey('cod', order, key);
        expect(await getCheckoutIdempotencyKey('cod', order)).not.toBe(key);
    });

    it('clears only the completed Stripe attempt key', async () => {
        const order = {
            products: [{ productId: 'product-2', quantity: 1 }],
            shippingAddress: { city: 'Test' },
        };
        const key = await getCheckoutIdempotencyKey('stripe', order);

        clearCheckoutIdempotencyKeyByValue('stripe', key);

        expect(await getCheckoutIdempotencyKey('stripe', order)).not.toBe(key);
    });
});
