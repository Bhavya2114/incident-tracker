import { capitalize } from '../utils/format.js';

const SEVERITIES = ['critical', 'medium', 'small'];

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

const getTotal = (day) => SEVERITIES.reduce((sum, severity) => sum + day[severity], 0);

// A stacked bar chart. The busiest day fills the full height.
// Hover over a day, or reach it with the Tab key, to see its numbers.
export default function DailyChart({ days }) {
  const highest = Math.max(...days.map(getTotal), 1);

  return (
    <>
      <ul className="chart-legend">
        {SEVERITIES.map((severity) => (
          <li key={severity}>
            <span className={`chart-key fill-${severity}`} />
            {capitalize(severity)}
          </li>
        ))}
      </ul>
      <ol className="chart">
        {days.map((day) => (
          <li key={day.date} tabIndex={0}>
            <div className="chart-track">
              <span className="chart-value">{getTotal(day) || ''}</span>
              {SEVERITIES.filter((severity) => day[severity] > 0).map((severity) => (
                <div
                  key={severity}
                  className={`chart-bar fill-${severity}`}
                  style={{ height: `${(day[severity] / highest) * 80}%` }}
                />
              ))}
            </div>
            <span className="muted">{weekdayFormat.format(new Date(day.date))}</span>
            <div className="chart-tooltip">
              <strong>{dateFormat.format(new Date(day.date))}</strong>
              {SEVERITIES.map((severity) => (
                <span key={severity}>
                  {capitalize(severity)}: {day[severity]}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
