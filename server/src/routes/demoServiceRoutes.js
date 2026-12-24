import { Router } from 'express';
import * as demoServiceController from '../controllers/demoServiceController.js';
import { allowFields, validateProblem } from '../middleware/validateRequest.js';

const router = Router();

router.get('/', demoServiceController.getHealth);
router.post('/check', demoServiceController.checkNow);
router.post('/break', allowFields('problem'), validateProblem, demoServiceController.breakService);
router.post('/repair', demoServiceController.repairService);

export default router;
