import mongoose from 'mongoose';

// Tells an engineer that an incident was assigned to them.
const messageSchema = new mongoose.Schema(
  {
    engineer: { type: String, required: true },
    incidentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', required: true },
    text: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

messageSchema.index({ createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);
