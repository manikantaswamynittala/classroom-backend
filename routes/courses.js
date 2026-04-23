const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const Course = require('../models/Course');

// Get all courses (for students to browse)
const getCourses = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 10 } = req.query;

    let query = { isPublished: true };

    if (category) {
      query.category = category;
    }

    if (search) {
      query.$text = { $search: search };
    }

    const courses = await Course.find(query)
      .populate('teacherId', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Course.countDocuments(query);

    res.json({
      courses,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single course
const getCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacherId', 'name email')
      .populate('subjects');

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create course (teacher only)
const createCourse = async (req, res) => {
  try {
    console.log('[COURSE] Creating course for teacher:', req.user._id);

    let thumbnailUrl = null;

    // Handle thumbnail upload
    if (req.files && req.files.thumbnail) {
      const thumbnail = req.files.thumbnail;
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      const maxSize = 5 * 1024 * 1024; // 5MB

      if (!allowedTypes.includes(thumbnail.mimetype)) {
        return res.status(400).json({ message: 'Invalid thumbnail type. Only JPEG, PNG, and GIF are allowed' });
      }

      if (thumbnail.size > maxSize) {
        return res.status(400).json({ message: 'Thumbnail size too large. Maximum 5MB allowed' });
      }

      // Generate unique filename
      const fileName = `course-${Date.now()}-${thumbnail.name}`;
      const uploadPath = `uploads/thumbnails/${fileName}`;

      // Ensure directory exists
      const fs = require('fs');
      const path = require('path');
      const dir = path.dirname(uploadPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Move file to uploads directory
      await thumbnail.mv(uploadPath);
      thumbnailUrl = `/uploads/thumbnails/${fileName}`;

      console.log('[COURSE] Thumbnail uploaded:', thumbnailUrl);
    }

    const courseData = {
      ...req.body,
      teacherId: req.user._id,
      thumbnail: thumbnailUrl
    };

    const course = new Course(courseData);
    await course.save();

    console.log('[COURSE] Course created successfully:', course._id);
    res.status(201).json(course);
  } catch (error) {
    console.error('[COURSE] Error creating course:', error.message);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: error.message });
  }
};

// Update course (teacher only)
const updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this course' });
    }

    Object.assign(course, req.body);
    await course.save();

    res.json(course);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: error.message });
  }
};

// Delete course (teacher only)
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this course' });
    }

    await course.deleteOne();
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get teacher's courses
const getTeacherCourses = async (req, res) => {
  try {
    const courses = await Course.find({ teacherId: req.user._id })
      .populate('subjects')
      .sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Enroll in course (student only)
const enrollInCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!course.isPublished) {
      return res.status(400).json({ message: 'Course is not published yet' });
    }

    const isEnrolled = course.enrolledStudents.some(
      enrollment => enrollment.student.toString() === req.user._id.toString()
    );

    if (isEnrolled) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }

    course.enrolledStudents.push({
      student: req.user._id,
      enrolledAt: new Date()
    });

    await course.save();
    res.json({ message: 'Enrolled successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get enrolled courses (student only)
const getEnrolledCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      'enrolledStudents.student': req.user._id
    })
    .populate('teacherId', 'name email')
    .populate('subjects')
    .sort({ 'enrolledStudents.enrolledAt': -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all courses (for admin)
const getAllCoursesAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = 'all' } = req.query;

    let query = {};

    // Add search filter
    if (search) {
      query.$text = { $search: search };
    }

    // Add status filter
    if (status === 'published') {
      query.isPublished = true;
    } else if (status === 'unpublished') {
      query.isPublished = false;
    }

    const courses = await Course.find(query)
      .populate('teacherId', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Course.countDocuments(query);

    res.json({
      courses,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Publish course (admin only)
const publishCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    course.isPublished = true;
    await course.save();

    res.json({ message: 'Course published successfully', course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Unpublish course (admin only)
const unpublishCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    course.isPublished = false;
    await course.save();

    res.json({ message: 'Course unpublished successfully', course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const router = express.Router();

// Public routes
router.get('/', getCourses);

// Specific routes (must come before /:id route)
router.get('/teacher/my', authMiddleware, roleMiddleware('teacher'), getTeacherCourses);
router.get('/student/enrolled', authMiddleware, roleMiddleware('student'), getEnrolledCourses);
router.get('/admin/all', authMiddleware, roleMiddleware('admin'), getAllCoursesAdmin);

// Dynamic route (must come after specific routes)
router.get('/:id', getCourse);

// Teacher routes
router.post('/', authMiddleware, roleMiddleware('teacher'), createCourse);
router.put('/:id', authMiddleware, roleMiddleware('teacher'), updateCourse);
router.delete('/:id', authMiddleware, roleMiddleware('teacher'), deleteCourse);

// Student routes
router.post('/:id/enroll', authMiddleware, roleMiddleware('student'), enrollInCourse);

// Admin routes
router.put('/:id/publish', authMiddleware, roleMiddleware('admin'), publishCourse);
router.put('/:id/unpublish', authMiddleware, roleMiddleware('admin'), unpublishCourse);
router.delete('/admin/:id', authMiddleware, roleMiddleware('admin'), deleteCourse);

module.exports = router;