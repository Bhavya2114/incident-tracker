import { Link } from 'react-router';
import { formatDate } from '../utils/format.js';
import Badge from './Badge.jsx';

export default function IncidentTable({ incidents }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Incident</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident._id} className={incident.isOverdue ? 'row-overdue' : undefined}>
              <td>
                <Link to={`/incidents/${incident._id}`}>{incident.title}</Link>
                <div className="muted">
                  {incident.service}
                  {incident.isOverdue && <strong className="overdue"> · Overdue</strong>}
                </div>
              </td>
              <td>
                <Badge value={incident.severity} />
              </td>
              <td>
                <Badge value={incident.status} />
              </td>
              <td>{incident.assignee || <span className="muted">Nobody</span>}</td>
              <td className="nowrap">{formatDate(incident.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
