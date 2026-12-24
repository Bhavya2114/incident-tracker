import { OVERDUE_AFTER_MS, SEVERITIES, STATUSES } from '../constants/incident.js';
import { Incident } from '../models/Incident.js';

const MAX_OVERDUE_SHOWN = 5;

export async function getDashboard() {
  const unresolved = { status: { $ne: 'resolved' } };
  const overdueSince = new Date(Date.now() - OVERDUE_AFTER_MS);

  const [statusCounts, unresolvedBySeverity, averageFixTimeMs, overdueIncidents] =
    await Promise.all([
      countBy('status', STATUSES),
      countBy('severity', SEVERITIES, unresolved),
      getAverageFixTime(),
      Incident.find({ ...unresolved, severity: 'critical', createdAt: { $lt: overdueSince } })
        .sort({ createdAt: 1 })
        .limit(MAX_OVERDUE_SHOWN),
    ]);

  return { statusCounts, unresolvedBySeverity, averageFixTimeMs, overdueIncidents };
}

// Returns a count for every value, including 0 for values with no incidents.
async function countBy(field, values, filter = {}) {
  const rows = await Incident.aggregate([
    { $match: filter },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((row) => [row._id, row.count]));
  return Object.fromEntries(values.map((value) => [value, counts.get(value) ?? 0]));
}

// Subtracting two dates in MongoDB gives milliseconds. Null means nothing is resolved yet.
async function getAverageFixTime() {
  const [result] = await Incident.aggregate([
    { $match: { status: 'resolved' } },
    { $group: { _id: null, average: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
  ]);
  return result?.average ?? null;
}
