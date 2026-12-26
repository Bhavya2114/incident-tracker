import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import * as incidentController from '../controllers/incidentController.js';
import { aiLimit } from '../middleware/aiLimit.js';
import {
  allowFields,
  validateId,
  validateListQuery,
  validateNote,
  validateStatus,
} from '../middleware/validateRequest.js';

const EDITABLE_FIELDS = ['title', 'description', 'service', 'severity', 'assignee'];

const router = Router();

router.post('/', allowFields(...EDITABLE_FIELDS), incidentController.createIncident);
router.get('/', validateListQuery, incidentController.listIncidents);

router.use('/:id', validateId);
router.get('/:id', incidentController.getIncident);
router.patch('/:id', allowFields(...EDITABLE_FIELDS), incidentController.updateIncident);
router.patch('/:id/status', allowFields('status'), validateStatus, incidentController.changeStatus);
router.post('/:id/notes', allowFields('message'), validateNote, incidentController.addNote);
router.post('/:id/ai-suggestion', aiLimit, aiController.askAi);
router.post('/:id/ai-suggestion/approve', aiController.approveSuggestion);
router.post('/:id/ai-advice', aiLimit, aiController.giveAdvice);
router.post('/:id/ai-report', aiLimit, aiController.writeReport);
router.delete('/:id', incidentController.deleteIncident);

export default router;
