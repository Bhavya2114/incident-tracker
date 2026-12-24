export const DEMO_SERVICE_NAME = 'demo-service';

export const CHECK_INTERVAL_MS = 30 * 1000;

export const MAX_FIX_ATTEMPTS = 2;

// A sleeping or restarting service can miss a check or two without being broken.
export const MISSED_CHECKS_LIMIT = 3;

// What to do about each problem a health check can find.
// Only a problem with a "fix" is repaired automatically. The fix must be listed here,
// so nobody can make the server run anything else.
export const PROBLEMS = {
  cache_full: {
    title: 'Demo service cache is full',
    description: 'The health check found that the cache of the demo service is full.',
    severity: 'small',
    fix: { path: '/clear-cache', label: 'clear the cache' },
  },
  database_down: {
    title: 'Demo service lost its database',
    description: 'The health check found that the demo service cannot reach its database.',
    severity: 'critical',
  },
  unreachable: {
    title: 'Demo service is not responding',
    description: `The demo service did not answer ${MISSED_CHECKS_LIMIT} health checks in a row.`,
    severity: 'critical',
  },
};

// The ways a user can break the demo service.
export const BREAK_OPTIONS = ['cache_full', 'cache_stuck', 'database_down'];
