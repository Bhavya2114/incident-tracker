import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// The free AI plan is small and the app has no login, so all visitors share one limit.
export const aiLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: () => env.aiRequestsPerHour,
  keyGenerator: () => 'all visitors',
  handler: (req, res, next) => {
    next(new AppError(429, 'Too many AI requests in the last hour. Try again later'));
  },
});
