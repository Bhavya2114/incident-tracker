import { Router } from 'express';
import * as messageController from '../controllers/messageController.js';
import { validateId } from '../middleware/validateRequest.js';

const router = Router();

router.get('/', messageController.listMessages);
router.patch('/:id/read', validateId, messageController.markAsRead);

export default router;
