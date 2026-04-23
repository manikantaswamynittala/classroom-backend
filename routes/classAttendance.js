const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const attendanceController = require('../controllers/attendanceController');

const router = express.Router();

router.use(authMiddleware);

// GET all or filtered
router.get('/', attendanceController.getSession);

// POST new class attendance (teacher)
router.post('/mark', 
  roleMiddleware(['teacher', 'admin', 'super_admin']),
  attendanceController.markClassAttendance
);

// PUT update (admin only)
router.put('/:id', 
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.updateClassAttendance
);

// GET student attendance
router.get('/student', 
  roleMiddleware(['student', 'teacher', 'admin', 'super_admin']),
  attendanceController.getStudentAttendance
);

// GET report
router.get('/report', 
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.getMonthlyReport
);

module.exports = router;

