const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.post('/create', authenticateUser, orderController.createOrder);
router.post('/verify', authenticateUser, orderController.verifyPayment);
router.get('/my-orders', authenticateUser, orderController.getMyOrders);
router.post('/:id/cancel', authenticateUser, orderController.cancelOrder);
router.get('/:id', authenticateUser, orderController.getOrderById);

module.exports = router;
