const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });

// A small bar chart. Each bar's height is its share of the busiest day.
export default function DailyChart({ days }) {
  const highest = Math.max(...days.map((day) => day.count), 1);

  return (
    <ol className="chart">
      {days.map(({ date, count }) => (
        <li key={date} title={`${date}: ${count} reported`}>
          <span className="chart-value">{count}</span>
          <div className="chart-track">
            <div className="chart-bar" style={{ height: `${(count / highest) * 100}%` }} />
          </div>
          <span className="muted">{weekdayFormat.format(new Date(date))}</span>
        </li>
      ))}
    </ol>
  );
}
