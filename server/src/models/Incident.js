import mongoose from 'mongoose';
import {
  OVERDUE_AFTER_MS,
  SEVERITIES,
  SOURCES,
  STATUSES,
  SUGGESTION_STATUSES,
} from '../constants/incident.js';

// The newest answer from the AI. "fix" is empty when the AI found no suitable fix.
const suggestionSchema = new mongoose.Schema(
  {
    cause: { type: String, required: true },
    explanation: { type: String, required: true },
    fix: { type: String },
    fixLabel: { type: String },
    status: { type: String, enum: SUGGESTION_STATUSES, default: 'pending' },
    // When the approved fix started, to find fixes that never finished.
    startedAt: { type: Date },
  },
  { _id: false },
);

// Advice from the AI for an incident that a person reported. The app cannot run these steps.
const adviceSchema = new mongoose.Schema(
  {
    cause: { type: String, required: true },
    steps: { type: [String], required: true },
  },
  { _id: false },
);

// Written by the AI after the incident is resolved.
const reportSchema = new mongoose.Schema(
  {
    summary: { type: String, required: true },
    cause: { type: String, required: true },
    resolution: { type: String, required: true },
    prevention: { type: [String], required: true },
  },
  { _id: false },
);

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
    // Set only when the app fixed the problem without help from a person.
    fixedAutomatically: { type: Boolean, default: false },
    aiSuggestion: { type: suggestionSchema },
    aiAdvice: { type: adviceSchema },
    aiReport: { type: reportSchema },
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
