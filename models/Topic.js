const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema({
  chapterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chapter',
    required: [true, 'Topic must belong to a chapter']
  },
  title: {
    type: String,
    required: [true, 'Please add a topic title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters'],
    default: ''
  },
  lessons: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson'
  }],
  order: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
topicSchema.index({ chapterId: 1 });
topicSchema.index({ order: 1 });

// Virtual for lesson count
topicSchema.virtual('lessonCount').get(function() {
  return this.lessons.length;
});

// Pre-save middleware to set order if not provided
topicSchema.pre('save', async function(next) {
  if (this.isNew && this.order === 0) {
    try {
      const Topic = mongoose.model('Topic');
      const lastTopic = await Topic.findOne({ chapterId: this.chapterId })
        .sort({ order: -1 });
      this.order = lastTopic ? lastTopic.order + 1 : 1;
    } catch (error) {
      console.error('Error setting topic order:', error);
    }
  }
  next();
});

// Static method to find topics by chapter
topicSchema.statics.findByChapter = function(chapterId) {
  return this.find({ chapterId, isActive: true }).sort({ order: 1 });
};

module.exports = mongoose.model('Topic', topicSchema);