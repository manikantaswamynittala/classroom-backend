const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const Topic = require('../models/Topic');
const Chapter = require('../models/Chapter');
const Subject = require('../models/Subject');
const Course = require('../models/Course');

// Get topics for a chapter
const getTopics = async (req, res) => {
  try {
    const { chapterId } = req.params;

    // Verify chapter exists and user has access
    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' });
    }

    // Verify subject and course access
    const subject = await Subject.findById(chapter.subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    const course = await Course.findById(subject.courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check access permissions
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

    const topics = await Topic.find({ chapterId, isActive: true })
      .populate('lessons')
      .sort({ order: 1 });

    res.json(topics);
  } catch (error) {
    console.error('[TOPIC] Error getting topics:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// Create topic (teacher only)
const createTopic = async (req, res) => {
  try {
    const { chapterId } = req.params;
    const { title, description, order } = req.body;

    console.log(`[TOPIC] Creating topic for chapter: ${chapterId}`);

    // Verify chapter exists and teacher owns the course
    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      console.log(`[TOPIC] Chapter not found: ${chapterId}`);
      return res.status(404).json({ message: 'Chapter not found' });
    }

    const subject = await Subject.findById(chapter.subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    const course = await Course.findById(subject.courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[TOPIC] Unauthorized: teacher ${req.user._id} trying to create topic for course ${course._id}`);
      return res.status(403).json({ message: 'Not authorized to create topics for this course' });
    }

    const topic = new Topic({
      chapterId,
      title,
      description,
      order: order || 0
    });

    await topic.save();

    console.log(`[TOPIC] Topic created successfully: ${topic._id}`);
    res.status(201).json(topic);
  } catch (error) {
    console.error(`[TOPIC] Error creating topic: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Update topic (teacher only)
const updateTopic = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, order } = req.body;

    console.log(`[TOPIC] Updating topic: ${id}`);

    const topic = await Topic.findById(id);
    if (!topic) {
      console.log(`[TOPIC] Topic not found: ${id}`);
      return res.status(404).json({ message: 'Topic not found' });
    }

    // Verify ownership
    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[TOPIC] Unauthorized: teacher ${req.user._id} trying to update topic ${id}`);
      return res.status(403).json({ message: 'Not authorized to update this topic' });
    }

    topic.title = title || topic.title;
    topic.description = description || topic.description;
    topic.order = order !== undefined ? order : topic.order;

    await topic.save();

    console.log(`[TOPIC] Topic updated successfully: ${id}`);
    res.json(topic);
  } catch (error) {
    console.error(`[TOPIC] Error updating topic ${req.params.id}: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Delete topic (teacher only)
const deleteTopic = async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`[TOPIC] Deleting topic: ${id}`);

    const topic = await Topic.findById(id);
    if (!topic) {
      console.log(`[TOPIC] Topic not found: ${id}`);
      return res.status(404).json({ message: 'Topic not found' });
    }

    // Verify ownership
    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[TOPIC] Unauthorized: teacher ${req.user._id} trying to delete topic ${id}`);
      return res.status(403).json({ message: 'Not authorized to delete this topic' });
    }

    await topic.deleteOne();

    console.log(`[TOPIC] Topic deleted successfully: ${id}`);
    res.json({ message: 'Topic deleted successfully' });
  } catch (error) {
    console.error(`[TOPIC] Error deleting topic ${req.params.id}: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

const router = express.Router();

// All topic routes require authentication
router.use(authMiddleware);

// Get topics for a chapter (students and teachers)
router.get('/chapter/:chapterId', getTopics);

// Teacher-only routes
router.post('/chapter/:chapterId', roleMiddleware('teacher'), createTopic);
router.put('/:id', roleMiddleware('teacher'), updateTopic);
router.delete('/:id', roleMiddleware('teacher'), deleteTopic);

module.exports = router;