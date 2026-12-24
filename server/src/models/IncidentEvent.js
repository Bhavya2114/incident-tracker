import mongoose from 'mongoose';
import { EVENT_TYPES } from '../constants/incident.js';

// One entry in an incident's timeline.
const incidentEventSchema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
    },
    type: { type: String, enum: EVENT_TYPES, required: true },
    message: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Timelines are read for one incident at a time, oldest event first.
incidentEventSchema.index({ incidentId: 1, createdAt: 1 });

export const IncidentEvent = mongoose.model('IncidentEvent', incidentEventSchema);
