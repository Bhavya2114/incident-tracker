export const SEVERITIES = ['small', 'medium', 'critical'];

export const STATUSES = ['open', 'investigating', 'resolved'];

export const SOURCES = ['manual', 'auto'];

export const EVENT_TYPES = [
  'created',
  'updated',
  'assigned',
  'status_changed',
  'note',
  'auto_fix',
  'ai_suggestion',
  'ai_fix',
  'ai_report',
  'repaired',
];

export const SUGGESTION_STATUSES = ['pending', 'running', 'worked', 'failed'];

// The only status each status can move to. Resolved is final.
export const NEXT_STATUS = {
  open: 'investigating',
  investigating: 'resolved',
  resolved: null,
};

// A critical incident that is not resolved after this long is overdue.
export const OVERDUE_AFTER_MS = 60 * 60 * 1000;
