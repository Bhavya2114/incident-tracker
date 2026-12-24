import { Router } from 'express';
import * as incidentController from '../controllers/incidentController.js';
import {
  allowFields,
  validateIncidentId,
  validateListQuery,
  validateNote,
  validateStatus,
} from '../middleware/validateRequest.js';

const EDITABLE_FIELDS = ['title', 'description', 'service', 'severity', 'assignee'];

const router = Router();

router.post('/', allowFields(...EDITABLE_FIELDS), incidentController.createIncident);
router.get('/', validateListQuery, incidentController.listIncidents);

router.use('/:id', validateIncidentId);
router.get('/:id', incidentController.getIncident);
router.patch('/:id', allowFields(...EDITABLE_FIELDS), incidentController.updateIncident);
router.patch('/:id/status', allowFields('status'), validateStatus, incidentController.changeStatus);
router.post('/:id/notes', allowFields('message'), validateNote, incidentController.addNote);
router.delete('/:id', incidentController.deleteIncident);

export default router;
