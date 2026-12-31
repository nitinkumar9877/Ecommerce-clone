'use client';

import { useRef, useState } from 'react';
import { FiAlertCircle, FiCheck, FiCreditCard, FiTruck } from 'react-icons/fi';
import { customerAPIs } from '@/services/customer.services';
import { getApiErrorMessage } from '@/utils/api-error.utils';
import styles from './orders.module.scss';

const initialAddress = {
    name: '',
    phoneNum: '',
    addressLine: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
};

const pendingStripeCartKey = 'shopsphere-pending-stripe-cart';

function getErrorMessage(error) {
    return getApiErrorMessage(error, 'We could not place your order. Please try again.');
}

export default function CustomerCheckout({ id, cartItems, user, onOrderPlaced }) {
    const [address, setAddress] = useState({
        ...initialAddress,
        name: user?.name || user?.username || '',
        phoneNum: user?.phoneNum || '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('cod');
    const submitLock = useRef(false);

    const updateAddress = (event) => {
        setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));
        setError('');
    };

    const submitOrder = async (event) => {
        event.preventDefault();
        if (submitLock.current) return;
        submitLock.current = true;
        setError('');
        setSubmitting(true);

        try {
            if (paymentMethod === 'stripe') {
                window.sessionStorage.setItem(
                    pendingStripeCartKey,
                    JSON.stringify(cartItems.map(({ product }) => String(product._id))),
                );
            }
            const orderData = {
                products: cartItems.map(({ product, quantity }) => ({
                    productId: product._id,
                    quantity: Number(quantity),
                })),
                shippingAddress: address,
            };
            const response = paymentMethod === 'stripe'
                ? await customerAPIs.createOrderUsingStripe(orderData)
                : await customerAPIs.createOrder(orderData);
            const body = response?.data ?? response;
            if (body?.success !== true) {
                throw new Error(body?.message || 'We could not confirm the order response. Check your order history before trying again.');
            }

            if (paymentMethod === 'stripe') {
                const checkoutUrl = body.payment?.url;
                let checkout;
                try {
                    checkout = new URL(checkoutUrl);
                } catch {
                    throw new Error('Stripe did not return a valid secure checkout link. Check your order history before trying again.');
                }
                if (checkout.protocol !== 'https:' || checkout.hostname !== 'checkout.stripe.com') {
                    throw new Error('Stripe returned an unexpected checkout link. Check your order history before trying again.');
                }
                window.location.assign(checkout.href);
                return;
            }

            const order = body.order ?? body.data?.order ?? body.data;
            if (!order?._id && !order?.id) {
                throw new Error('The order response did not include an order ID. Check your order history before trying again.');
            }
            onOrderPlaced(order);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    return (
        <form className={styles.checkout} id={id} onSubmit={submitOrder}>
            <div className={styles.checkoutHeading}>
                <span className={styles.checkoutIcon}><FiTruck aria-hidden="true" /></span>
                <div>
                    <h3>Delivery details</h3>
                    <p>Where should we bring your order?</p>
                </div>
            </div>

            {error && <p className={styles.error} role="alert"><FiAlertCircle aria-hidden="true" />{error}</p>}

            <div className={styles.addressFields}>
                <label className={styles.wideField}>
                    Full name
                    <input autoComplete="name" name="name" minLength="3" required value={address.name} onChange={updateAddress} />
                </label>
                <label>
                    Phone number
                    <input autoComplete="tel" inputMode="numeric" name="phoneNum" pattern="[0-9]{10}" maxLength="10" required value={address.phoneNum} onChange={updateAddress} />
                </label>
                <label className={styles.wideField}>
                    Address
                    <input autoComplete="street-address" name="addressLine" minLength="5" required value={address.addressLine} onChange={updateAddress} />
                </label>
                <label>
                    City
                    <input autoComplete="address-level2" name="city" minLength="2" required value={address.city} onChange={updateAddress} />
                </label>
                <label>
                    State
                    <input autoComplete="address-level1" name="state" minLength="2" required value={address.state} onChange={updateAddress} />
                </label>
                <label>
                    PIN code
                    <input autoComplete="postal-code" inputMode="numeric" name="pincode" pattern="[0-9]{6}" maxLength="6" required value={address.pincode} onChange={updateAddress} />
                </label>
                <label>
                    Country
                    <input autoComplete="country-name" name="country" minLength="2" required value={address.country} onChange={updateAddress} />
                </label>
            </div>

            <fieldset className={styles.paymentOptions}>
                <legend>Choose how to pay</legend>
                <label className={`${styles.paymentOption} ${paymentMethod === 'cod' ? styles.paymentSelected : ''}`}>
                    <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => { setPaymentMethod('cod'); setError(''); }}
                    />
                    <FiTruck aria-hidden="true" />
                    <span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span>
                    {paymentMethod === 'cod' && <FiCheck className={styles.paymentCheck} aria-hidden="true" />}
                </label>
                <label className={`${styles.paymentOption} ${paymentMethod === 'stripe' ? styles.paymentSelected : ''}`}>
                    <input
                        type="radio"
                        name="paymentMethod"
                        value="stripe"
                        checked={paymentMethod === 'stripe'}
                        onChange={() => { setPaymentMethod('stripe'); setError(''); }}
                    />
                    <FiCreditCard aria-hidden="true" />
                    <span><strong>Card or supported wallet</strong><small>Secure checkout powered by Stripe</small></span>
                    {paymentMethod === 'stripe' && <FiCheck className={styles.paymentCheck} aria-hidden="true" />}
                </label>
            </fieldset>

            <button className={styles.placeOrderButton} type="submit" disabled={submitting}>
                {submitting
                    ? (paymentMethod === 'stripe' ? 'Opening secure checkout…' : 'Placing your order…')
                    : (paymentMethod === 'stripe' ? 'Continue to secure checkout' : 'Place COD order')}
            </button>
            <p className={styles.checkoutFootnote}>
                {paymentMethod === 'stripe'
                    ? 'You will enter your payment details on Stripe’s secure checkout page.'
                    : 'Your order is sent securely using your signed-in customer session.'}
            </p>
        </form>
    );
}
