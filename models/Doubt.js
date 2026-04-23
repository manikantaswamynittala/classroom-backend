const mongoose = require('mongoose');

const doubtSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Doubt must belong to a student']
  },
  question: {
    type: String,
    required: [true, 'Please add a question'],
    maxlength: [2000, 'Question cannot be more than 2000 characters']
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Doubt must belong to a subject']
  },
  reply: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
doubtSchema.index({ studentId: 1 });
doubtSchema.index({ subjectId: 1 });
doubtSchema.index({ createdAt: -1 });

// Virtual for reply count
doubtSchema.virtual('replyCount').get(function() {
  return this.replies ? this.replies.length : 0;
});

// Virtual for upvote count
doubtSchema.virtual('upvoteCount').get(function() {
  return this.upvotes.length;
});

// Virtual for resolution time
doubtSchema.virtual('resolutionTime').get(function() {
  if (this.resolvedAt && this.createdAt) {
    return Math.round((this.resolvedAt - this.createdAt) / (1000 * 60 * 60)); // in hours
  }
  return null;
});

// Pre-save middleware to calculate response time
doubtSchema.pre('save', function(next) {
  if (this.status === 'resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
    if (this.createdAt) {
      this.responseTime = Math.round((this.resolvedAt - this.createdAt) / (1000 * 60 * 60));
    }
  }
  next();
});

// Instance method to assign doubt
doubtSchema.methods.assignTo = function(teacherId) {
  this.assignedTo = teacherId;
  if (this.status === 'open') {
    this.status = 'in_progress';
  }
  return this.save();
};

// Instance method to resolve doubt
doubtSchema.methods.resolve = function(resolvedBy) {
  this.status = 'resolved';
  this.resolvedBy = resolvedBy;
  this.resolvedAt = new Date();
  return this.save();
};

// Instance method to check if user has upvoted
doubtSchema.methods.isUpvotedBy = function(userId) {
  return this.upvotes.some(upvote =>
    upvote.user.toString() === userId.toString()
  );
};

// Instance method to toggle upvote
doubtSchema.methods.toggleUpvote = function(userId) {
  const upvoteIndex = this.upvotes.findIndex(upvote =>
    upvote.user.toString() === userId.toString()
  );

  if (upvoteIndex > -1) {
    this.upvotes.splice(upvoteIndex, 1);
    return false; // removed upvote
  } else {
    this.upvotes.push({
      user: userId,
      upvotedAt: new Date()
    });
    return true; // added upvote
  }
};

// Instance method to add satisfaction rating
doubtSchema.methods.addSatisfaction = function(rating, feedback = '') {
  this.satisfaction = {
    rating: rating,
    feedback: feedback,
    givenAt: new Date()
  };
  return this.save();
};

// Instance method to increment views
doubtSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

module.exports = mongoose.model('Doubt', doubtSchema);