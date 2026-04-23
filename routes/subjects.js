const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const Subject = require('../models/Subject');
const Course = require('../models/Course');

// Get subjects for a course
const getSubjects = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Verify course exists and user has access
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if user is enrolled (for students) or is the teacher
    if (req.user.role === 'student') {
      const isEnrolled = course.enrolledStudents.some(
        enrollment => enrollment.student.toString() === req.user._id.toString()
      );
      if (!isEnrolled) {
        return res.status(403).json({ message: 'Not enrolled in this course' });
      }
    } else if (req.user.role === 'teacher') {
      if (course.teacherId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to view this course' });
      }
    }

    const subjects = await Subject.find({ courseId, isActive: true })
      .populate('chapters')
      .sort({ order: 1 });

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create subject (teacher only)
const createSubject = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, order } = req.body;

    // Verify course exists and teacher owns it
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to add subjects to this course' });
    }

    const subject = new Subject({
      courseId,
      title,
      description,
      order: order || 0
    });

    await subject.save();

    // Add subject to course
    course.subjects.push(subject._id);
    await course.save();

    res.status(201).json(subject);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: error.message });
  }
};

// Update subject (teacher only)
const updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    // Verify teacher owns the course
    const course = await Course.findById(subject.courseId);
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this subject' });
    }

    Object.assign(subject, req.body);
    await subject.save();

    res.json(subject);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: error.message });
  }
};

// Delete subject (teacher only)
const deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    // Verify teacher owns the course
    const course = await Course.findById(subject.courseId);
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this subject' });
    }

    // Remove subject from course
    course.subjects = course.subjects.filter(
      subjId => subjId.toString() !== subject._id.toString()
    );
    await course.save();

    await subject.deleteOne();
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({ isActive: true })
      .populate('courseId', 'title')
      .sort({ title: 1 });

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const router = express.Router();

// All subject routes require authentication
router.use(authMiddleware);

// Admin routes
router.get('/admin/all', roleMiddleware('admin'), getAllSubjects);

// Get subjects for a course (students and teachers)
router.get('/course/:courseId', getSubjects);

// Teacher-only routes
router.post('/course/:courseId', roleMiddleware('teacher'), createSubject);
router.put('/:id', roleMiddleware('teacher'), updateSubject);
router.delete('/:id', roleMiddleware('teacher'), deleteSubject);

module.exports = router;