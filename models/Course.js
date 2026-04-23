const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a course title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a course description'],
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  thumbnail: {
    type: String,
    default: null
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    enum: ['mathematics', 'physics', 'chemistry', 'biology', 'computer-science', 'english', 'history', 'geography', 'economics', 'other']
  },
  price: {
    type: Number,
    required: [true, 'Please add a price'],
    min: [0, 'Price cannot be negative']
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Course must have a teacher']
  },
  enrolledStudents: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  }],
  subjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  totalLessons: {
    type: Number,
    default: 0,
    min: 0
  },
  totalDuration: {
    type: Number, // in minutes
    default: 0,
    min: 0
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  tags: [{
    type: String,
    trim: true
  }],
  prerequisites: [{
    type: String,
    trim: true
  }],
  learningOutcomes: [{
    type: String,
    trim: true
  }],
  language: {
    type: String,
    default: 'English',
    enum: ['English', 'Hindi', 'Other']
  },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
courseSchema.index({ teacherId: 1 });
courseSchema.index({ category: 1 });
courseSchema.index({ isPublished: 1 });
courseSchema.index({ title: 'text', description: 'text' }); // Text search

// Virtual for enrollment count
courseSchema.virtual('enrollmentCount').get(function() {
  return this.enrolledStudents ? this.enrolledStudents.length : 0;
});

// Virtual for average rating
courseSchema.virtual('averageRating').get(function() {
  return this.rating ? this.rating.average : 0;
});

// Pre-save middleware to update total lessons and duration
courseSchema.pre('save', async function(next) {
  if (this.isModified('subjects')) {
    try {
      // Calculate total lessons and duration from subjects
      const Subject = mongoose.model('Subject');
      const subjects = await Subject.find({ _id: { $in: this.subjects } })
        .populate('chapters');

      let totalLessons = 0;
      let totalDuration = 0;

      for (const subject of subjects) {
        for (const chapterId of subject.chapters) {
          const Chapter = mongoose.model('Chapter');
          const chapter = await Chapter.findById(chapterId).populate('topics');

          for (const topicId of chapter.topics) {
            const Topic = mongoose.model('Topic');
            const topic = await Topic.findById(topicId).populate('lessons');

            for (const lessonId of topic.lessons) {
              const Lesson = mongoose.model('Lesson');
              const lesson = await Lesson.findById(lessonId);

              if (lesson) {
                totalLessons++;
                totalDuration += lesson.duration || 0;
              }
            }
          }
        }
      }

      this.totalLessons = totalLessons;
      this.totalDuration = totalDuration;
    } catch (error) {
      console.error('Error calculating course stats:', error);
    }
  }
  next();
});

// Static method to find published courses
courseSchema.statics.findPublished = function() {
  return this.find({ isPublished: true });
};

// Static method to find courses by teacher
courseSchema.statics.findByTeacher = function(teacherId) {
  return this.find({ teacherId });
};

// Instance method to check if user is enrolled
courseSchema.methods.isEnrolled = function(userId) {
  return this.enrolledStudents.some(enrollment =>
    enrollment.student.toString() === userId.toString()
  );
};

// Instance method to enroll student
courseSchema.methods.enrollStudent = function(studentId) {
  if (!this.isEnrolled(studentId)) {
    this.enrolledStudents.push({
      student: studentId,
      enrolledAt: new Date()
    });
    return true;
  }
  return false;
};

module.exports = mongoose.model('Course', courseSchema);