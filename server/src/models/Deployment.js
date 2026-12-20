const mongoose = require('mongoose');

const DEPLOYMENT_STATUSES = ['pending', 'running', 'success', 'failed'];
const ENVIRONMENTS = ['development', 'staging', 'production'];
const LOG_SEVERITIES = ['info', 'warn', 'error'];

const logSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Log message is required'],
      trim: true,
      maxlength: 5000
    },
    severity: {
      type: String,
      enum: LOG_SEVERITIES,
      default: 'info'
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const deploymentSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      maxlength: 80
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      default: 'production'
    },
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      default: 'pending',
      index: true
    },
    commitHash: {
      type: String,
      trim: true,
      default: ''
    },
    logs: {
      type: [logSchema],
      default: []
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

deploymentSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Deployment', deploymentSchema);
module.exports.DEPLOYMENT_STATUSES = DEPLOYMENT_STATUSES;
module.exports.ENVIRONMENTS = ENVIRONMENTS;
module.exports.LOG_SEVERITIES = LOG_SEVERITIES;
