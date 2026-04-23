const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: [true, 'Question must belong to a test']
  },
  questionText: {
    type: String,
    required: [true, 'Please add question text'],
    maxlength: [1000, 'Question text cannot be more than 1000 characters']
  },
  questionType: {
    type: String,
    enum: ['multiple_choice', 'true_false', 'short_answer', 'essay'],
    default: 'multiple_choice'
  },
  options: [{
    text: {
      type: String,
      required: function() {
        return this.questionType === 'multiple_choice';
      },
      maxlength: [500, 'Option text cannot be more than 500 characters']
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  }],
  correctAnswer: {
    type: String,
    required: function() {
      return this.questionType === 'short_answer' || this.questionType === 'essay';
    },
    maxlength: [1000, 'Correct answer cannot be more than 1000 characters']
  },
  marks: {
    type: Number,
    required: [true, 'Please specify marks for this question'],
    min: [0, 'Marks cannot be negative'],
    default: 1
  },
  explanation: {
    type: String,
    maxlength: [500, 'Explanation cannot be more than 500 characters'],
    default: ''
  },
  order: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot be more than 50 characters']
  }],
  timeLimit: {
    type: Number, // in seconds, null means no limit
    default: null,
    min: [10, 'Time limit must be at least 10 seconds']
  },
  hint: {
    type: String,
    maxlength: [200, 'Hint cannot be more than 200 characters'],
    default: ''
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
questionSchema.index({ testId: 1 });
questionSchema.index({ questionType: 1 });
questionSchema.index({ difficulty: 1 });
questionSchema.index({ order: 1 });

// Virtual for option count
questionSchema.virtual('optionCount').get(function() {
  return this.options.length;
});

// Virtual for correct option index
questionSchema.virtual('correctOptionIndex').get(function() {
  if (this.questionType !== 'multiple_choice') return null;
  return this.options.findIndex(option => option.isCorrect);
});

// Pre-save middleware to set order if not provided
questionSchema.pre('save', async function(next) {
  if (this.isNew && this.order === 0) {
    try {
      const Question = mongoose.model('Question');
      const lastQuestion = await Question.findOne({ testId: this.testId })
        .sort({ order: -1 });
      this.order = lastQuestion ? lastQuestion.order + 1 : 1;
    } catch (error) {
      console.error('Error setting question order:', error);
    }
  }
  next();
});

// Pre-save validation for multiple choice questions
questionSchema.pre('save', function(next) {
  if (this.questionType === 'multiple_choice') {
    const correctOptions = this.options.filter(option => option.isCorrect);
    if (correctOptions.length === 0) {
      return next(new Error('Multiple choice question must have at least one correct option'));
    }
    if (this.options.length < 2) {
      return next(new Error('Multiple choice question must have at least 2 options'));
    }
  }
  next();
});

// Instance method to check if answer is correct
questionSchema.methods.checkAnswer = function(selectedOption) {
  if (this.questionType === 'multiple_choice') {
    return this.options[selectedOption] && this.options[selectedOption].isCorrect;
  } else if (this.questionType === 'true_false') {
    return this.correctAnswer === selectedOption.toString();
  } else if (this.questionType === 'short_answer' || this.questionType === 'essay') {
    // For short answer and essay, we might need manual grading
    return null; // Manual grading required
  }
  return false;
};

// Instance method to get correct answer text
questionSchema.methods.getCorrectAnswer = function() {
  if (this.questionType === 'multiple_choice') {
    const correctOption = this.options.find(option => option.isCorrect);
    return correctOption ? correctOption.text : null;
  }
  return this.correctAnswer;
};

// Instance method to validate question
questionSchema.methods.validateQuestion = function() {
  const errors = [];

  if (!this.questionText.trim()) {
    errors.push('Question text is required');
  }

  if (this.questionType === 'multiple_choice') {
    if (this.options.length < 2) {
      errors.push('Multiple choice questions must have at least 2 options');
    }
    const correctCount = this.options.filter(opt => opt.isCorrect).length;
    if (correctCount === 0) {
      errors.push('Multiple choice questions must have at least one correct option');
    }
  } else if (this.questionType === 'true_false') {
    if (!['true', 'false'].includes(this.correctAnswer)) {
      errors.push('True/False questions must have "true" or "false" as correct answer');
    }
  } else if (this.questionType === 'short_answer' || this.questionType === 'essay') {
    if (!this.correctAnswer.trim()) {
      errors.push('Correct answer is required for short answer and essay questions');
    }
  }

  if (this.marks <= 0) {
    errors.push('Marks must be greater than 0');
  }

  return {
    isValid: errors.length === 0,
    errors: errors
  };
};

// Static method to find questions by test
questionSchema.statics.findByTest = function(testId) {
  return this.find({ testId, isActive: true }).sort({ order: 1 });
};

// Static method to find questions by difficulty
questionSchema.statics.findByDifficulty = function(difficulty, limit = null) {
  const query = this.find({ difficulty, isActive: true }).sort({ createdAt: -1 });
  if (limit) query.limit(limit);
  return query;
};

module.exports = mongoose.model('Question', questionSchema);