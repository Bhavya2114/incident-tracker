import { NEXT_STATUS } from '../constants/incident.js';
import { Incident } from '../models/Incident.js';
import { IncidentEvent } from '../models/IncidentEvent.js';
import { Message } from '../models/Message.js';
import { AppError } from '../utils/AppError.js';
import { sendAssignmentMessage } from './messageService.js';

export function addEvent(incidentId, type, message) {
  return IncidentEvent.create({ incidentId, type, message });
}

export async function findIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'Incident not found');
  }
  return incident;
}

async function notifyAssignee(incident) {
  await sendAssignmentMessage(incident);
  await addEvent(incident._id, 'assigned', `${incident.assignee} was assigned and got a message`);
}

// Makes characters such as "(" or "*" match as plain text in a search.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createIncident(data) {
  const incident = await Incident.create(data);
  await addEvent(incident._id, 'created', `Incident created with ${incident.severity} severity`);
  if (incident.assignee) await notifyAssignee(incident);
  return incident;
}

export async function listIncidents({ search, severity, status, page, limit }) {
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { service: pattern }];
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  return {
    incidents,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getIncidentWithEvents(id) {
  const incident = await findIncident(id);
  const events = await IncidentEvent.find({ incidentId: id }).sort({ createdAt: 1, _id: 1 });
  return { incident, events };
}

export async function updateIncident(id, changes) {
  const incident = await findIncident(id);
  incident.set(changes);

  const changedFields = Object.keys(changes).filter((field) => incident.isModified(field));
  if (changedFields.length === 0) {
    return incident;
  }

  await incident.save();
  await addEvent(id, 'updated', `Updated ${changedFields.join(', ')}`);
  if (changedFields.includes('assignee') && incident.assignee) await notifyAssignee(incident);
  return incident;
}

export async function changeStatus(id, newStatus) {
  const { status: currentStatus } = await findIncident(id);

  if (NEXT_STATUS[currentStatus] !== newStatus) {
    throw new AppError(409, `Status cannot change from ${currentStatus} to ${newStatus}`);
  }

  // Matching on the current status stops two requests from making the same change.
  const incident = await Incident.findOneAndUpdate(
    { _id: id, status: currentStatus },
    { status: newStatus, resolvedAt: newStatus === 'resolved' ? new Date() : null },
    { returnDocument: 'after' },
  );
  if (!incident) {
    throw new AppError(409, 'Incident was changed by someone else. Refresh and try again');
  }

  await addEvent(id, 'status_changed', `Status changed from ${currentStatus} to ${newStatus}`);
  return incident;
}

// Moves an incident to resolved through the normal steps, so the timeline stays complete.
export async function resolveIncident(id) {
  const { status } = await findIncident(id);
  if (status === 'open') await changeStatus(id, 'investigating');
  if (status !== 'resolved') await changeStatus(id, 'resolved');
}

export async function addNote(id, message) {
  await findIncident(id);
  return addEvent(id, 'note', message);
}

export async function deleteIncident(id) {
  const incident = await findIncident(id);
  await Promise.all([
    IncidentEvent.deleteMany({ incidentId: id }),
    Message.deleteMany({ incidentId: id }),
  ]);
  await incident.deleteOne();
}
