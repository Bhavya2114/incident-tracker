import { Message } from '../models/Message.js';
import { AppError } from '../utils/AppError.js';

const MAX_MESSAGES_SHOWN = 30;

export function sendAssignmentMessage(incident) {
  return Message.create({
    engineer: incident.assignee,
    incidentId: incident._id,
    text: `Please look at this ${incident.severity} incident: ${incident.title}`,
  });
}

export async function listMessages() {
  const [messages, unreadCount] = await Promise.all([
    Message.find().sort({ createdAt: -1 }).limit(MAX_MESSAGES_SHOWN),
    Message.countDocuments({ readAt: null }),
  ]);
  return { messages, unreadCount };
}

export async function markAsRead(id) {
  const message = await Message.findByIdAndUpdate(
    id,
    { readAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!message) {
    throw new AppError(404, 'Message not found');
  }
  return message;
}
