import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { getDashboard } from './controllers/dashboardController.js';
import { getHealth } from './controllers/healthController.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { validateTimeZone } from './middleware/validateRequest.js';
import demoServiceRoutes from './routes/demoServiceRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import messageRoutes from './routes/messageRoutes.js';

// Kept separate from server.js so tests can use the app without opening a port.
const app = express();

app.use(cors({ origin: env.clientUrl }));
app.use(express.json());

app.get('/api/health', getHealth);
app.get('/api/dashboard', validateTimeZone, getDashboard);
app.use('/api/incidents', incidentRoutes);
app.use('/api/demo-service', demoServiceRoutes);
app.use('/api/messages', messageRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
