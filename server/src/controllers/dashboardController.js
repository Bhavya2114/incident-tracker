import * as dashboardService from '../services/dashboardService.js';

export async function getDashboard(req, res) {
  res.json(await dashboardService.getDashboard(res.locals.timeZone));
}
