import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export function notFound(req, res) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.path}` } });
}

// Every error in the app ends here, so all error responses have the same shape.
// Express recognises an error handler by its four parameters.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(err.errors).map(([field, error]) => [field, describeFieldError(field, error)]),
    );
    return res.status(400).json({ error: { message: 'Validation failed', fields } });
  }

  // The incident was deleted by another request while this one was saving it.
  if (err instanceof mongoose.Error.DocumentNotFoundError) {
    return res.status(404).json({ error: { message: 'Incident not found' } });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }

  // AppError uses statusCode. Express errors, such as "body too large", set it too.
  const statusCode = err.statusCode ?? 500;

  // Hide the details of unexpected errors from the client, but log them here.
  if (statusCode >= 500 && !(err instanceof AppError)) {
    console.error(err);
    return res.status(statusCode).json({ error: { message: 'Something went wrong on the server' } });
  }

  res.status(statusCode).json({ error: { message: err.message } });
}

function describeFieldError(field, error) {
  return error instanceof mongoose.Error.CastError ? `Invalid value for ${field}` : error.message;
}
