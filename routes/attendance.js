const express = require('express');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const attendanceController = require('../controllers/attendanceController');

const router = express.Router();

router.use(authMiddleware);

router.get(
  '/classes',
  roleMiddleware(['student', 'teacher', 'admin', 'super_admin']),
  attendanceController.getAccessibleClasses
);
router.get(
  '/students',
  roleMiddleware(['teacher', 'admin', 'super_admin']),
  attendanceController.getClassStudents
);
router.delete(
  '/:attendanceId',
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.deleteAttendance
);
router.post(
  '/mark',
  roleMiddleware(['student', 'teacher', 'admin', 'super_admin']),
  attendanceController.markAttendance
);
router.get(
  '/student',
  roleMiddleware(['student', 'teacher', 'admin', 'super_admin']),
  attendanceController.getStudentAttendance
);
router.get(
  '/report',
  roleMiddleware(['student', 'teacher', 'admin', 'super_admin']),
  attendanceController.getMonthlyReport
);
router.get(
  '/admin/stats',
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.getAdminAttendanceStats
);
router.get(
  '/admin/calendar',
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.getAdminAttendanceCalendar
);

// Class Attendance Routes (New)
router.get(
  '/class/:classId/date/:date',
  roleMiddleware(['teacher', 'admin', 'super_admin']),
  attendanceController.getClassAttendance
);
router.post(
  '/mark-class',
  roleMiddleware(['teacher', 'admin', 'super_admin']),
  attendanceController.markClassAttendance
);
router.put(
  '/class/:classId/date/:date',
  roleMiddleware(['teacher', 'admin', 'super_admin']),
  attendanceController.updateClassAttendance
);

// Attendance Configuration Routes (Admin & Super Admin only)
router.get(
  '/config',
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.getAttendanceConfig
);
router.post(
  '/config',
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.createOrUpdateAttendanceConfig
);
router.patch(
  '/config/toggle',
  roleMiddleware(['admin', 'super_admin']),
  attendanceController.toggleAttendanceConfig
);

module.exports = router;
