const mongoose = require('mongoose');

const testSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Test must belong to a subject']
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: [true, 'Test must belong to a class']
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Test must have a teacher']
  },
  title: {
    type: String,
    required: [true, 'Please add a test title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
testSchema.index({ subjectId: 1 });
testSchema.index({ classId: 1 });
testSchema.index({ teacherId: 1 });

module.exports = mongoose.model('Test', testSchema);