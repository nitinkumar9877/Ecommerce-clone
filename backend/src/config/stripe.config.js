const Stripe = require("stripe");
const configData = require("./environment.config.js");

if (!configData.STRIPE_SECRET_KEY) {
    throw new Error("Stripe secret key is missing");
}

const stripe = new Stripe(configData.STRIPE_SECRET_KEY);

module.exports = stripe;