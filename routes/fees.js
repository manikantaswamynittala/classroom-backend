const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const feeController = require('../controllers/feeController');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/fees - Get all fees with filters
router.get('/', roleMiddleware(['admin', 'super_admin', 'teacher', 'student']), feeController.getFees);

// GET /api/fees/report - Generate fee report
router.get('/report', roleMiddleware(['admin', 'super_admin']), feeController.generateFeeReport);

// GET /api/fees/:id - Get single fee record
router.get('/:id', roleMiddleware(['admin', 'super_admin', 'teacher', 'student']), feeController.getFeeById);

// POST /api/fees/:id/pay - Record a payment
router.post('/:id/pay', roleMiddleware(['admin', 'super_admin', 'student']), feeController.recordPayment);

// PUT /api/fees/:id - Update fee record
router.put('/:id', roleMiddleware(['admin', 'super_admin']), feeController.updateFee);

module.exports = router;
