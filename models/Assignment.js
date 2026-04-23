const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

assignmentSchema.virtual('classroomId')
  .get(function getClassroomId() {
    return this.classId;
  })
  .set(function setClassroomId(value) {
    this.classId = value;
  });

module.exports = mongoose.model('Assignment', assignmentSchema);
