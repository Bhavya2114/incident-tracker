import mongoose from 'mongoose';
import { OVERDUE_AFTER_MS, SEVERITIES, SOURCES, STATUSES } from '../constants/incident.js';

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description must be at most 2000 characters'],
    },
    service: {
      type: String,
      required: [true, 'Service is required'],
      trim: true,
      maxlength: [100, 'Service must be at most 100 characters'],
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: {
        values: SEVERITIES,
        message: `Severity must be one of: ${SEVERITIES.join(', ')}`,
      },
    },
    status: { type: String, enum: STATUSES, default: 'open' },
    source: { type: String, enum: SOURCES, default: 'manual' },
    // Set only by health checks, to recognise a problem that already has an incident.
    problem: { type: String },
    assignee: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Assignee must be at most 100 characters'],
    },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, id: false, toJSON: { virtuals: true } },
);

// Worked out each time an incident is sent to the client, not stored in MongoDB.
incidentSchema.virtual('isOverdue').get(function isOverdue() {
  return (
    this.severity === 'critical' &&
    this.status !== 'resolved' &&
    Date.now() - this.createdAt.getTime() > OVERDUE_AFTER_MS
  );
});

// The list is always sorted by newest first.
incidentSchema.index({ createdAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
