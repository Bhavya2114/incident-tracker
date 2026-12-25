import { OVERDUE_AFTER_MS, SEVERITIES, STATUSES } from '../constants/incident.js';
import { Incident } from '../models/Incident.js';

const MAX_OVERDUE_SHOWN = 5;
const MAX_LATEST_SHOWN = 5;
const DAYS_SHOWN = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function getDashboard(timeZone) {
  const unresolved = { status: { $ne: 'resolved' } };
  const overdueSince = new Date(Date.now() - OVERDUE_AFTER_MS);

  const [
    statusCounts,
    unresolvedBySeverity,
    averageFixTimeMs,
    fixedAutomatically,
    reportedPerDay,
    overdueIncidents,
    latestIncidents,
  ] = await Promise.all([
    countBy('status', STATUSES),
    countBy('severity', SEVERITIES, unresolved),
    getAverageFixTime(),
    // When an automatic fix fails, the severity becomes critical. So "small" means it worked.
    Incident.countDocuments({ source: 'auto', severity: 'small', status: 'resolved' }),
    countPerDay(timeZone),
    Incident.find({ ...unresolved, severity: 'critical', createdAt: { $lt: overdueSince } })
      .sort({ createdAt: 1 })
      .limit(MAX_OVERDUE_SHOWN),
    Incident.find().sort({ createdAt: -1 }).limit(MAX_LATEST_SHOWN),
  ]);

  return {
    statusCounts,
    unresolvedBySeverity,
    averageFixTimeMs,
    fixedAutomatically,
    reportedPerDay,
    overdueIncidents,
    latestIncidents,
  };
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

// Counts new incidents for each of the last 7 days, including days with none.
async function countPerDay(timeZone) {
  const now = Date.now();
  const rows = await Incident.aggregate([
    { $match: { createdAt: { $gte: new Date(now - DAYS_SHOWN * DAY_MS) } } },
    {
      $group: {
        _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: timeZone } },
        count: { $sum: 1 },
      },
    },
  ]);
  const counts = new Map(rows.map((row) => [row._id, row.count]));

  // The Canadian date format is year-month-day, the same as the format above.
  const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone });
  return Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const date = dayFormat.format(now - (DAYS_SHOWN - 1 - index) * DAY_MS);
    return { date, count: counts.get(date) ?? 0 };
  });
}

// Subtracting two dates in MongoDB gives milliseconds. Null means nothing is resolved yet.
async function getAverageFixTime() {
  const [result] = await Incident.aggregate([
    { $match: { status: 'resolved' } },
    { $group: { _id: null, average: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
  ]);
  return result?.average ?? null;
}
