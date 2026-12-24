export const SEVERITIES = ['small', 'medium', 'critical'];

export const STATUSES = ['open', 'investigating', 'resolved'];

export const SOURCES = ['manual', 'auto'];

export const EVENT_TYPES = ['created', 'updated', 'status_changed', 'note'];

// The only status each status can move to. Resolved is final.
export const NEXT_STATUS = {
  open: 'investigating',
  investigating: 'resolved',
  resolved: null,
};
