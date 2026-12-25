import mongoose from 'mongoose';
import { BREAK_OPTIONS } from '../constants/healthCheck.js';
import { SEVERITIES, STATUSES } from '../constants/incident.js';
import { AppError } from '../utils/AppError.js';

const MAX_PAGE_SIZE = 100;
const MAX_NOTE_LENGTH = 500;

export function validateIncidentId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new AppError(400, 'Invalid incident id');
  }
  next();
}

// Rejects empty bodies and any field that is not in the allowed list.
export function allowFields(...allowedFields) {
  return (req, res, next) => {
    const { body } = req;
    if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length) {
      throw new AppError(400, `Send a JSON object with: ${allowedFields.join(', ')}`);
    }

    const unknownFields = Object.keys(body).filter((field) => !allowedFields.includes(field));
    if (unknownFields.length > 0) {
      throw new AppError(400, `These fields are not allowed here: ${unknownFields.join(', ')}`);
    }
    next();
  };
}

export function validateStatus(req, res, next) {
  assertOneOf('Status', req.body.status, STATUSES);
  next();
}

export function validateProblem(req, res, next) {
  assertOneOf('Problem', req.body.problem, BREAK_OPTIONS);
  next();
}

export function validateNote(req, res, next) {
  const { message } = req.body;
  const length = typeof message === 'string' ? message.trim().length : 0;
  if (length < 1 || length > MAX_NOTE_LENGTH) {
    throw new AppError(400, `Message must be text of 1 to ${MAX_NOTE_LENGTH} characters`);
  }
  next();
}

// Saves the time zone in res.locals.timeZone. The default is UTC.
export function validateTimeZone(req, res, next) {
  const { timeZone = 'UTC' } = req.query;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
  } catch {
    throw new AppError(400, 'Unknown time zone');
  }
  res.locals.timeZone = timeZone;
  next();
}

// Checks the list filters and saves clean values in res.locals.filters.
export function validateListQuery(req, res, next) {
  const { search, severity, status, page = '1', limit = '10' } = req.query;

  if (search !== undefined && (typeof search !== 'string' || search.length > 100)) {
    throw new AppError(400, 'Search must be text of at most 100 characters');
  }
  if (severity) assertOneOf('Severity', severity, SEVERITIES);
  if (status) assertOneOf('Status', status, STATUSES);

  res.locals.filters = {
    search: search?.trim(),
    severity,
    status,
    page: parsePositiveInteger('Page', page),
    limit: parsePositiveInteger('Limit', limit, MAX_PAGE_SIZE),
  };
  next();
}

function assertOneOf(name, value, allowedValues) {
  if (!allowedValues.includes(value)) {
    throw new AppError(400, `${name} must be one of: ${allowedValues.join(', ')}`);
  }
}

function parsePositiveInteger(name, value, max = 1_000_000) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > max) {
    throw new AppError(400, `${name} must be a whole number from 1 to ${max}`);
  }
  return number;
}
