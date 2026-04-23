const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');
const Class = require('../models/Class');
const upload = require('../utils/upload');

const uploadSubmission = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ message: err });
    }

    try {
      const { assignmentId, textSubmission } = req.body;
      const studentId = req.user._id;

      // Check if assignment exists
      const assignment = await Assignment.findById(assignmentId);
      if (!assignment) {
        return res.status(404).json({ message: 'Assignment not found' });
      }

      const assignedClass = await Class.findById(assignment.classId);
      const isStudentInClass = assignedClass?.students.some(
        (classStudentId) => classStudentId.toString() === studentId.toString()
      );

      if (!isStudentInClass) {
        return res.status(403).json({ message: 'Unauthorized' });
      }

      // Check if already submitted
      const existingSubmission = await Submission.findOne({ assignmentId, studentId });
      if (existingSubmission) {
        return res.status(400).json({ message: 'Already submitted' });
      }

      const fileUrl = req.file ? req.file.path : null;

      const submission = new Submission({
        assignmentId,
        studentId,
        fileUrl,
        textSubmission
      });
      await submission.save();

      res.status(201).json(submission);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });
};

const getSubmissions = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    // Check if assignment exists and user is teacher
    const assignment = await Assignment.findById(assignmentId).populate('classId');
    if (!assignment || assignment.classId?.classTeacher?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const submissions = await Submission.find({ assignmentId }).populate('studentId', 'name email');
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const gradeSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { grade, feedback } = req.body;

    const submission = await Submission.findById(id).populate('assignmentId');
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const assignedClass = await Class.findById(submission.assignmentId.classId);
    if (assignedClass?.classTeacher?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    submission.grade = grade;
    submission.feedback = feedback;
    await submission.save();

    res.json(submission);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const router = express.Router();

router.post('/upload', authMiddleware, uploadSubmission);
router.get('/:assignmentId', authMiddleware, roleMiddleware('teacher'), getSubmissions);
router.put('/grade/:id', authMiddleware, roleMiddleware('teacher'), gradeSubmission);

module.exports = router;
