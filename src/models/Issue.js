const mongoose = require('mongoose');
const { ALLOWED_SEVERITIES, ALLOWED_STATUSES } = require('../utils/validators');

const aiAnalysisSchema = new mongoose.Schema(
  {
    probableRootCause: { type: String, default: null },
    explanation: { type: String, default: null },
    recommendedActions: { type: [String], default: [] },
    confidence: { type: Number, min: 0, max: 1, default: null },
    risks: { type: [String], default: [] },
    demoMode: { type: Boolean, default: false },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 3,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    codeSnippet: {
      type: String,
      default: '',
      maxlength: 20000,
    },
    language: {
      type: String,
      default: 'unknown',
      trim: true,
      maxlength: 50,
    },
    severity: {
      type: String,
      enum: ALLOWED_SEVERITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: ALLOWED_STATUSES,
      default: 'open',
    },

    // AI analysis result and its lifecycle status, separate from the
    // issue's own workflow status.
    aiAnalysis: { type: aiAnalysisSchema, default: null },
    aiRecommendations: { type: [String], default: [] },
    analysisStatus: {
      type: String,
      enum: ['none', 'queued', 'processing', 'completed', 'failed'],
      default: 'none',
    },
    analysisCreatedAt: { type: Date, default: null },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true } // createdAt, updatedAt
);

// Common query pattern: "give me this user's issues, newest first".
issueSchema.index({ user: 1, createdAt: -1 });

// Common query pattern used by the background worker: "find queued issues".
issueSchema.index({ analysisStatus: 1 });

issueSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Issue', issueSchema);
