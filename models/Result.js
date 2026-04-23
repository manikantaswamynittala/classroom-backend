const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Result must belong to a user']
  },
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: [true, 'Result must belong to a test']
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Result must belong to a course']
  },
  attemptNumber: {
    type: Number,
    required: [true, 'Attempt number is required'],
    min: [1, 'Attempt number must be at least 1']
  },
  score: {
    type: Number,
    required: [true, 'Score is required'],
    min: [0, 'Score cannot be negative']
  },
  totalMarks: {
    type: Number,
    required: [true, 'Total marks is required'],
    min: [1, 'Total marks must be at least 1']
  },
  percentage: {
    type: Number,
    min: [0, 'Percentage cannot be negative'],
    max: [100, 'Percentage cannot exceed 100']
  },
  grade: {
    type: String,
    enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'],
    default: null
  },
  status: {
    type: String,
    enum: ['passed', 'failed', 'pending_review'],
    default: 'pending_review'
  },
  startedAt: {
    type: Date,
    required: [true, 'Start time is required']
  },
  submittedAt: {
    type: Date,
    required: [true, 'Submission time is required']
  },
  timeSpent: {
    type: Number, // in minutes
    required: [true, 'Time spent is required'],
    min: [0, 'Time spent cannot be negative']
  },
  totalQuestions: {
    type: Number,
    required: [true, 'Total questions count is required'],
    min: [1, 'Must have at least 1 question']
  },
  correctAnswers: {
    type: Number,
    required: [true, 'Correct answers count is required'],
    min: [0, 'Correct answers cannot be negative']
  },
  incorrectAnswers: {
    type: Number,
    default: 0,
    min: [0, 'Incorrect answers cannot be negative']
  },
  skippedQuestions: {
    type: Number,
    default: 0,
    min: [0, 'Skipped questions cannot be negative']
  },
  answers: [{
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    },
    selectedOption: {
      type: Number,
      default: null
    },
    selectedAnswer: {
      type: String,
      default: ''
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    marksObtained: {
      type: Number,
      default: 0
    },
    timeSpent: {
      type: Number, // in seconds
      default: 0
    }
  }],
  feedback: {
    type: String,
    maxlength: [500, 'Feedback cannot be more than 500 characters'],
    default: ''
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  isPublished: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
resultSchema.index({ userId: 1 });
resultSchema.index({ testId: 1 });
resultSchema.index({ courseId: 1 });
resultSchema.index({ status: 1 });
resultSchema.index({ percentage: -1 });
resultSchema.index({ submittedAt: -1 });
resultSchema.index({ userId: 1, testId: 1, attemptNumber: 1 }, { unique: true });

// Virtual for accuracy percentage
resultSchema.virtual('accuracy').get(function() {
  if (this.totalQuestions === 0) return 0;
  return Math.round((this.correctAnswers / this.totalQuestions) * 100);
});

// Virtual for time efficiency (questions per minute)
resultSchema.virtual('questionsPerMinute').get(function() {
  if (this.timeSpent === 0) return 0;
  return Math.round((this.totalQuestions / this.timeSpent) * 100) / 100;
});

// Pre-save middleware to calculate percentage and grade
resultSchema.pre('save', function(next) {
  // Calculate percentage
  if (this.totalMarks > 0) {
    this.percentage = Math.round((this.score / this.totalMarks) * 100);
  }

  // Assign grade based on percentage
  if (this.percentage >= 95) this.grade = 'A+';
  else if (this.percentage >= 90) this.grade = 'A';
  else if (this.percentage >= 85) this.grade = 'B+';
  else if (this.percentage >= 80) this.grade = 'B';
  else if (this.percentage >= 75) this.grade = 'C+';
  else if (this.percentage >= 70) this.grade = 'C';
  else if (this.percentage >= 60) this.grade = 'D';
  else this.grade = 'F';

  // Determine status
  if (this.status === 'pending_review') {
    // Auto-determine status based on passing criteria
    // This would typically be set by the test's passing marks
    // For now, assume 60% is passing
    this.status = this.percentage >= 60 ? 'passed' : 'failed';
  }

  next();
});

// Instance method to publish result
resultSchema.methods.publish = function() {
  this.isPublished = true;
  return this.save();
};

// Instance method to add feedback
resultSchema.methods.addFeedback = function(feedback, reviewedBy) {
  this.feedback = feedback;
  this.reviewedBy = reviewedBy;
  this.reviewedAt = new Date();
  return this.save();
};

// Instance method to get detailed analysis
resultSchema.methods.getAnalysis = function() {
  const analysis = {
    totalQuestions: this.totalQuestions,
    correctAnswers: this.correctAnswers,
    incorrectAnswers: this.incorrectAnswers,
    skippedQuestions: this.skippedQuestions,
    accuracy: this.accuracy,
    score: this.score,
    totalMarks: this.totalMarks,
    percentage: this.percentage,
    grade: this.grade,
    timeSpent: this.timeSpent,
    questionsPerMinute: this.questionsPerMinute,
    status: this.status
  };

  return analysis;
};

// Static method to find user's results for a course
resultSchema.statics.findUserResults = function(userId, courseId = null) {
  const query = { userId, isPublished: true };
  if (courseId) query.courseId = courseId;

  return this.find(query)
    .populate('testId', 'title testType totalMarks')
    .populate('courseId', 'title')
    .sort({ submittedAt: -1 });
};

// Static method to find test results
resultSchema.statics.findTestResults = function(testId) {
  return this.find({ testId, isPublished: true })
    .populate('userId', 'name email')
    .sort({ percentage: -1 });
};

// Static method to get course statistics
resultSchema.statics.getCourseStats = function(courseId) {
  return this.aggregate([
    { $match: { courseId: mongoose.Types.ObjectId(courseId), isPublished: true } },
    {
      $group: {
        _id: null,
        totalStudents: { $addToSet: '$userId' },
        averageScore: { $avg: '$percentage' },
        highestScore: { $max: '$percentage' },
        lowestScore: { $min: '$percentage' },
        passRate: {
          $avg: {
            $cond: [{ $eq: ['$status', 'passed'] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        totalStudents: { $size: '$totalStudents' },
        averageScore: { $round: ['$averageScore', 2] },
        highestScore: 1,
        lowestScore: 1,
        passRate: { $multiply: ['$passRate', 100] }
      }
    }
  ]);
};

module.exports = mongoose.model('Result', resultSchema);