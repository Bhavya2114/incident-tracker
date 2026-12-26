export const DEMO_SERVICE_NAME = 'demo-service';

export const CHECK_INTERVAL_MS = 30 * 1000;

// An approved fix normally takes seconds. After this time, it was interrupted.
export const FIX_TIME_LIMIT_MS = 2 * 60 * 1000;

export const MAX_FIX_ATTEMPTS = 2;

// A sleeping or restarting service can miss a check or two without being broken.
export const MISSED_CHECKS_LIMIT = 3;

// Everything the app is able to do to the demo service. Neither a user nor the AI
// can make the server run anything that is not in this list.
export const FIXES = {
  clear_cache: {
    path: '/clear-cache',
    label: 'clear the cache',
    description: 'Removes old pages from the cache',
  },
  restart_cache: {
    path: '/restart-cache',
    label: 'restart the cache',
    description: 'Restarts the cache. Useful when the cache does not react to being cleared',
  },
  reconnect_database: {
    path: '/reconnect-database',
    label: 'reconnect the database',
    description: 'Opens the connection between the website and the database again',
  },
};

// What to do about each problem a health check can find.
// Only a problem with a "fix" is repaired automatically. For the others, an engineer is called.
export const PROBLEMS = {
  cache_full: {
    title: 'Demo service cache is full',
    description: 'The health check found that the cache of the demo service is full.',
    severity: 'small',
    fix: FIXES.clear_cache,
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
