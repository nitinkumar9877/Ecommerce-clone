const { Router } = require('express');
const orderRouter = require('./order/order.routes');

const customerRoutes = Router();

customerRoutes.get('/', (req, res) => {
    res.send('Customer routes');
});

customerRoutes.use("/order", orderRouter);
module.exports = customerRoutes;