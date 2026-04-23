const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const Lesson = require('../models/Lesson');
const Topic = require('../models/Topic');
const Chapter = require('../models/Chapter');
const Subject = require('../models/Subject');
const Course = require('../models/Course');

// Get lessons for a topic
const getLessons = async (req, res) => {
  try {
    const { topicId } = req.params;

    // Verify topic exists and user has access
    const topic = await Topic.findById(topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }

    // Verify chapter, subject and course access
    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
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

    const lessons = await Lesson.find({ topicId, isActive: true })
      .sort({ order: 1 });

    res.json(lessons);
  } catch (error) {
    console.error('[LESSON] Error getting lessons:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// Create lesson (teacher only)
const createLesson = async (req, res) => {
  try {
    const { topicId } = req.params;
    const { title, description, lessonType, videoUrl, pdfUrl, notes, duration, order, isFreePreview } = req.body;

    console.log(`[LESSON] Creating lesson for topic: ${topicId}, type: ${lessonType}`);

    // Verify topic exists and teacher owns the course
    const topic = await Topic.findById(topicId);
    if (!topic) {
      console.log(`[LESSON] Topic not found: ${topicId}`);
      return res.status(404).json({ message: 'Topic not found' });
    }

    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[LESSON] Unauthorized: teacher ${req.user._id} trying to create lesson for course ${course._id}`);
      return res.status(403).json({ message: 'Not authorized to create lessons for this course' });
    }

    const lesson = new Lesson({
      topicId,
      title,
      description,
      lessonType,
      videoUrl,
      pdfUrl,
      notes,
      duration,
      order: order || 0,
      isFreePreview: isFreePreview || false
    });

    await lesson.save();

    console.log(`[LESSON] Lesson created successfully: ${lesson._id}`);
    res.status(201).json(lesson);
  } catch (error) {
    console.error(`[LESSON] Error creating lesson: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Update lesson (teacher only)
const updateLesson = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, lessonType, videoUrl, pdfUrl, notes, duration, order, isFreePreview } = req.body;

    console.log(`[LESSON] Updating lesson: ${id}`);

    const lesson = await Lesson.findById(id);
    if (!lesson) {
      console.log(`[LESSON] Lesson not found: ${id}`);
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Verify ownership
    const topic = await Topic.findById(lesson.topicId);
    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[LESSON] Unauthorized: teacher ${req.user._id} trying to update lesson ${id}`);
      return res.status(403).json({ message: 'Not authorized to update this lesson' });
    }

    lesson.title = title || lesson.title;
    lesson.description = description || lesson.description;
    lesson.lessonType = lessonType || lesson.lessonType;
    lesson.videoUrl = videoUrl !== undefined ? videoUrl : lesson.videoUrl;
    lesson.pdfUrl = pdfUrl !== undefined ? pdfUrl : lesson.pdfUrl;
    lesson.notes = notes !== undefined ? notes : lesson.notes;
    lesson.duration = duration !== undefined ? duration : lesson.duration;
    lesson.order = order !== undefined ? order : lesson.order;
    lesson.isFreePreview = isFreePreview !== undefined ? isFreePreview : lesson.isFreePreview;

    await lesson.save();

    console.log(`[LESSON] Lesson updated successfully: ${id}`);
    res.json(lesson);
  } catch (error) {
    console.error(`[LESSON] Error updating lesson ${req.params.id}: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Delete lesson (teacher only)
const deleteLesson = async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`[LESSON] Deleting lesson: ${id}`);

    const lesson = await Lesson.findById(id);
    if (!lesson) {
      console.log(`[LESSON] Lesson not found: ${id}`);
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Verify ownership
    const topic = await Topic.findById(lesson.topicId);
    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[LESSON] Unauthorized: teacher ${req.user._id} trying to delete lesson ${id}`);
      return res.status(403).json({ message: 'Not authorized to delete this lesson' });
    }

    await lesson.deleteOne();

    console.log(`[LESSON] Lesson deleted successfully: ${id}`);
    res.json({ message: 'Lesson deleted successfully' });
  } catch (error) {
    console.error(`[LESSON] Error deleting lesson ${req.params.id}: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Upload lesson file
const uploadLessonFile = async (req, res) => {
  try {
    const { topicId } = req.params;

    console.log(`[LESSON] Uploading file for topic: ${topicId}`);

    // Verify topic exists and teacher owns the course
    const topic = await Topic.findById(topicId);
    if (!topic) {
      console.log(`[LESSON] Topic not found: ${topicId}`);
      return res.status(404).json({ message: 'Topic not found' });
    }

    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      console.log(`[LESSON] Unauthorized: teacher ${req.user._id} trying to upload file for course ${course._id}`);
      return res.status(403).json({ message: 'Not authorized to upload files for this course' });
    }

    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ message: 'No files were uploaded' });
    }

    const file = req.files.file;
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'application/pdf'];
    const maxSize = 100 * 1024 * 1024; // 100MB

    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Only video and PDF files are allowed' });
    }

    if (file.size > maxSize) {
      return res.status(400).json({ message: 'File size too large. Maximum 100MB allowed' });
    }

    // Generate unique filename
    const fileName = `${Date.now()}-${file.name}`;
    const uploadPath = `uploads/lessons/${fileName}`;

    // Move file to uploads directory
    await file.mv(uploadPath);

    const fileUrl = `/uploads/lessons/${fileName}`;

    console.log(`[LESSON] File uploaded successfully: ${fileUrl}`);
    res.json({
      message: 'File uploaded successfully',
      fileUrl,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.mimetype
    });
  } catch (error) {
    console.error(`[LESSON] Error uploading file: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Get single lesson by ID
const getLessonById = async (req, res) => {
  try {
    const { id } = req.params;

    const lesson = await Lesson.findById(id);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Verify chapter exists
    const chapter = await Chapter.findById(lesson.chapterId);
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' });
    }

    // Check access permissions based on subject assignments
    if (req.user.role === 'student') {
      const SubjectAssignment = require('../models/SubjectAssignment');
      const isAssignedToClass = await SubjectAssignment.exists({
        subjectId: chapter.subjectId,
        classId: req.user.class,
        schoolId: req.user.school
      });

      if (!isAssignedToClass) {
        return res.status(403).json({ message: 'Not authorized to view this lesson' });
      }
    } else if (req.user.role === 'teacher') {
      const SubjectAssignment = require('../models/SubjectAssignment');
      const isAssignedTeacher = await SubjectAssignment.exists({
        subjectId: chapter.subjectId,
        teacherId: req.user._id,
        schoolId: req.user.school
      });

      if (!isAssignedTeacher) {
        return res.status(403).json({ message: 'Not authorized to view this lesson' });
      }
    }

    res.json(lesson);
  } catch (error) {
    console.error(`[LESSON] Error getting lesson ${req.params.id}: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Mark lesson as completed by student
const markLessonComplete = async (req, res) => {
  try {
    const { id } = req.params;

    const lesson = await Lesson.findById(id);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Verify student is enrolled in the course
    const topic = await Topic.findById(lesson.topicId);
    const chapter = await Chapter.findById(topic.chapterId);
    const subject = await Subject.findById(chapter.subjectId);
    const course = await Course.findById(subject.courseId);

    const isEnrolled = course.enrolledStudents.some(
      enrollment => enrollment.student.toString() === req.user._id.toString()
    );
    if (!isEnrolled) {
      return res.status(403).json({ message: 'Not enrolled in this course' });
    }

    // Check if already completed
    const alreadyCompleted = lesson.completedBy.some(
      completion => completion.user.toString() === req.user._id.toString()
    );

    if (!alreadyCompleted) {
      lesson.completedBy.push({
        user: req.user._id,
        completedAt: new Date()
      });
      await lesson.save();
    }

    res.json({ message: 'Lesson marked as completed', lesson });
  } catch (error) {
    console.error(`[LESSON] Error marking lesson complete ${req.params.id}: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Get lessons for a chapter (including all topics and their lessons)
const getLessonsByChapter = async (req, res) => {
  try {
    const { chapterId } = req.params;

    // Verify chapter exists
    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' });
    }

    // Check access permissions based on subject assignments
    if (req.user.role === 'student') {
      const SubjectAssignment = require('../models/SubjectAssignment');
      const isAssignedToClass = await SubjectAssignment.exists({
        subjectId: chapter.subjectId,
        classId: req.user.class,
        schoolId: req.user.school
      });

      if (!isAssignedToClass) {
        return res.status(403).json({ message: 'Not authorized to view this chapter' });
      }
    } else if (req.user.role === 'teacher') {
      const SubjectAssignment = require('../models/SubjectAssignment');
      const isAssignedTeacher = await SubjectAssignment.exists({
        subjectId: chapter.subjectId,
        teacherId: req.user._id,
        schoolId: req.user.school
      });

      if (!isAssignedTeacher) {
        return res.status(403).json({ message: 'Not authorized to view this chapter' });
      }
    }

    // Get all lessons for the chapter
    const lessons = await Lesson.find({ chapterId })
      .sort({ createdAt: 1 });

    res.json(lessons);
  } catch (error) {
    console.error(`[LESSON] Error getting lessons by chapter: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

// Get all video lessons for student assigned subjects
const getVideoLessons = async (req, res) => {
  try {
    // Find all subject assignments for the student
    const SubjectAssignment = require('../models/SubjectAssignment');
    const assignments = await SubjectAssignment.find({
      classId: req.user.class,
      schoolId: req.user.school
    }).select('subjectId');

    const subjectIds = assignments.map(a => a.subjectId);

    if (subjectIds.length === 0) {
      return res.json([]);
    }

    // Find all chapters in those subjects
    const chapters = await Chapter.find({ subjectId: { $in: subjectIds } }).select('_id subjectId');
    const chapterIds = chapters.map(chapter => chapter._id);

    // Find all video lessons in those chapters
    const videoLessons = await Lesson.find({
      chapterId: { $in: chapterIds },
      type: 'video'
    })
    .populate({
      path: 'chapterId',
      select: 'title subjectId',
      populate: {
        path: 'subjectId',
        select: 'title createdBy'
      }
    })
    .sort({ createdAt: -1 });

    res.json(videoLessons);
  } catch (error) {
    console.error(`[LESSON] Error getting video lessons: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

const router = express.Router();

// All lesson routes require authentication
router.use(authMiddleware);

// Specific routes (must come before dynamic :id route)
router.get('/videos', roleMiddleware('student'), getVideoLessons);
router.get('/chapter/:chapterId', getLessonsByChapter);
router.get('/topic/:topicId', getLessons);

// Dynamic route (must come after specific routes)
router.get('/:id', getLessonById);

// Mutation routes
router.post('/topic/:topicId', roleMiddleware('teacher'), createLesson);
router.put('/:id', roleMiddleware('teacher'), updateLesson);
router.delete('/:id', roleMiddleware('teacher'), deleteLesson);
router.post('/topic/:topicId/upload', roleMiddleware('teacher'), uploadLessonFile);
router.post('/:id/complete', roleMiddleware('student'), markLessonComplete);

module.exports = router;