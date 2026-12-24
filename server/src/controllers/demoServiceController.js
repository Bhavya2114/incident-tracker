import { sendCommand } from '../services/demoServiceClient.js';
import { getServiceHealth, runHealthCheck } from '../services/healthCheckService.js';

export async function getHealth(req, res) {
  res.json(await getServiceHealth());
}

export async function checkNow(req, res) {
  await runHealthCheck();
  res.json(await getServiceHealth());
}

export async function breakService(req, res) {
  await sendCommand('/break', { problem: req.body.problem });
  res.status(204).end();
}

export async function repairService(req, res) {
  await sendCommand('/repair');
  res.status(204).end();
}
