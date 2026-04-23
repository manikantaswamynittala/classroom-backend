const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const Assignment = require('../models/Assignment');
const Class = require('../models/Class');

const createAssignment = async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;
    const classId = req.body.classId || req.body.classroomId;

    const assignedClass = await Class.findById(classId);
    if (!assignedClass || assignedClass.classTeacher?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const assignment = new Assignment({ title, description, dueDate, classId });
    await assignment.save();

    res.status(201).json(assignment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAssignments = async (req, res) => {
  try {
    const { classId } = req.params;

    const assignedClass = await Class.findById(classId);
    if (!assignedClass) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const isTeacher = assignedClass.classTeacher?.toString() === req.user._id.toString();
    const isStudent = assignedClass.students.some(
      (studentId) => studentId.toString() === req.user._id.toString()
    );

    if (!isTeacher && !isStudent) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const assignments = await Assignment.find({ classId });
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const router = express.Router();

router.post('/create', authMiddleware, roleMiddleware('teacher'), createAssignment);
router.get('/:classId', authMiddleware, getAssignments);

module.exports = router;
