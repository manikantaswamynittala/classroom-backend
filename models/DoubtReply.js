const mongoose = require('mongoose');

const doubtReplySchema = new mongoose.Schema({
  doubtId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doubt',
    required: [true, 'Reply must belong to a doubt']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reply must belong to a user']
  },
  content: {
    type: String,
    required: [true, 'Reply content is required'],
    maxlength: [2000, 'Reply content cannot be more than 2000 characters']
  },
  isSolution: {
    type: Boolean,
    default: false
  },
  attachments: [{
    filename: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    fileType: {
      type: String,
      enum: ['image', 'pdf', 'document', 'video'],
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  upvotes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    upvotedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  },
  parentReplyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DoubtReply',
    default: null
  },
  replies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DoubtReply'
  }],
  mentions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: {
      type: String,
      required: true
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
doubtReplySchema.index({ doubtId: 1 });
doubtReplySchema.index({ userId: 1 });
doubtReplySchema.index({ parentReplyId: 1 });
doubtReplySchema.index({ createdAt: 1 });
doubtReplySchema.index({ isSolution: 1 });

// Virtual for upvote count
doubtReplySchema.virtual('upvoteCount').get(function() {
  return this.upvotes.length;
});

// Virtual for reply count
doubtReplySchema.virtual('replyCount').get(function() {
  return this.replies.length;
});

// Virtual for depth (for nested replies)
doubtReplySchema.virtual('depth').get(function() {
  let depth = 0;
  let currentReply = this;
  while (currentReply.parentReplyId) {
    depth++;
    // In a real implementation, you'd need to populate parentReplyId
    // For now, this is a simplified version
    break; // Prevent infinite loop in this context
  }
  return depth;
});

// Pre-save middleware to update doubt's last activity
doubtReplySchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const Doubt = mongoose.model('Doubt');
      await Doubt.findByIdAndUpdate(this.doubtId, {
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating doubt last activity:', error);
    }
  }
  next();
});

// Instance method to mark as solution
doubtReplySchema.methods.markAsSolution = async function() {
  if (this.isSolution) return;

  try {
    const DoubtReply = mongoose.model('DoubtReply');
    const Doubt = mongoose.model('Doubt');

    // Remove solution mark from other replies
    await DoubtReply.updateMany(
      { doubtId: this.doubtId, isSolution: true },
      { isSolution: false }
    );

    // Mark this reply as solution
    this.isSolution = true;

    // Update doubt status to resolved
    await Doubt.findByIdAndUpdate(this.doubtId, {
      status: 'resolved',
      resolvedAt: new Date(),
      resolvedBy: this.userId
    });

    return this.save();
  } catch (error) {
    throw error;
  }
};

// Instance method to check if user has upvoted
doubtReplySchema.methods.isUpvotedBy = function(userId) {
  return this.upvotes.some(upvote =>
    upvote.user.toString() === userId.toString()
  );
};

// Instance method to toggle upvote
doubtReplySchema.methods.toggleUpvote = function(userId) {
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

// Instance method to add reply
doubtReplySchema.methods.addReply = function(replyId) {
  if (!this.replies.includes(replyId)) {
    this.replies.push(replyId);
  }
  return this.save();
};

// Instance method to edit content
doubtReplySchema.methods.edit = function(newContent) {
  this.content = newContent;
  this.isEdited = true;
  this.editedAt = new Date();
  return this.save();
};

// Static method to find replies by doubt
doubtReplySchema.statics.findByDoubt = function(doubtId) {
  return this.find({ doubtId, parentReplyId: null })
    .populate('userId', 'name email profilePicture role')
    .populate({
      path: 'replies',
      populate: {
        path: 'userId',
        select: 'name email profilePicture role'
      }
    })
    .sort({ createdAt: 1 });
};

// Static method to find all replies for a doubt (including nested)
doubtReplySchema.statics.findAllByDoubt = function(doubtId) {
  return this.find({ doubtId })
    .populate('userId', 'name email profilePicture role')
    .populate('parentReplyId', 'content')
    .sort({ createdAt: 1 });
};

// Static method to find user's replies
doubtReplySchema.statics.findUserReplies = function(userId, doubtId = null) {
  const query = { userId };
  if (doubtId) query.doubtId = doubtId;

  return this.find(query)
    .populate('doubtId', 'title status')
    .sort({ createdAt: -1 });
};

// Static method to find solution replies
doubtReplySchema.statics.findSolutions = function(doubtId) {
  return this.find({ doubtId, isSolution: true })
    .populate('userId', 'name email profilePicture role')
    .sort({ createdAt: -1 });
};

// Static method to get most upvoted replies
doubtReplySchema.statics.getMostUpvoted = function(doubtId, limit = 5) {
  return this.aggregate([
    { $match: { doubtId: mongoose.Types.ObjectId(doubtId) } },
    {
      $addFields: {
        upvoteCount: { $size: '$upvotes' }
      }
    },
    { $sort: { upvoteCount: -1, createdAt: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $project: {
        content: 1,
        upvoteCount: 1,
        createdAt: 1,
        'user.name': 1,
        'user.email': 1,
        'user.profilePicture': 1,
        'user.role': 1
      }
    }
  ]);
};

module.exports = mongoose.model('DoubtReply', doubtReplySchema);