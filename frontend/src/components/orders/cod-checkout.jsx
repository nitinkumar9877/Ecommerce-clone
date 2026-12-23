'use client';

import { useState } from 'react';
import { FiAlertCircle, FiCheck, FiCreditCard, FiTruck } from 'react-icons/fi';
import { customerAPIs } from '@/services/customer.services';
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

function getErrorMessage(error) {
    return error.response?.data?.message || error.message || 'We could not place your order. Please try again.';
}

export default function CodCheckout({ id, cartItems, user, onOrderPlaced }) {
    const [address, setAddress] = useState({
        ...initialAddress,
        name: user?.name || user?.username || '',
        phoneNum: user?.phoneNum || '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const updateAddress = (event) => {
        setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));
        setError('');
    };

    const submitOrder = async (event) => {
        event.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const response = await customerAPIs.createOrder({
                products: cartItems.map(({ product, quantity }) => ({
                    productId: product._id,
                    quantity: Number(quantity),
                })),
                shippingAddress: address,
            });
            const body = response?.data ?? response;
            if (body?.success !== true) {
                throw new Error(body?.message || 'We could not confirm the order response. Check your order history before trying again.');
            }
            const order = body.order ?? body.data?.order ?? body.data;
            if (!order?._id && !order?.id) {
                throw new Error('The order response did not include an order ID. Check your order history before trying again.');
            }
            onOrderPlaced(order);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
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

            <div className={styles.paymentOptions} aria-label="Payment method">
                <div className={`${styles.paymentOption} ${styles.paymentSelected}`}>
                    <FiTruck aria-hidden="true" />
                    <span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span>
                    <FiCheck className={styles.paymentCheck} aria-hidden="true" />
                </div>
                <div className={`${styles.paymentOption} ${styles.paymentUnavailable}`} aria-disabled="true">
                    <FiCreditCard aria-hidden="true" />
                    <span><strong>UPI payment</strong><small>Coming soon</small></span>
                </div>
            </div>

            <button className={styles.placeOrderButton} type="submit" disabled={submitting}>
                {submitting ? 'Placing your order…' : 'Place COD order'}
            </button>
            <p className={styles.checkoutFootnote}>Your order is sent securely using your signed-in customer session.</p>
        </form>
    );
}
