import { ENGINEERS } from '../constants/engineers.js';
import { Incident } from '../models/Incident.js';

// Picks the engineer with the fewest unresolved incidents.
export async function findFreeEngineer() {
  const workloads = await Promise.all(
    ENGINEERS.map(async (name) => ({
      name,
      count: await Incident.countDocuments({ assignee: name, status: { $ne: 'resolved' } }),
    })),
  );
  workloads.sort((a, b) => a.count - b.count);
  return workloads[0].name;
}
