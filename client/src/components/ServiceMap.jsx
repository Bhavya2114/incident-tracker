const STATUS_LABELS = { ok: 'Working', slow: 'Slow', full: 'Full', down: 'Down', unknown: 'Unknown' };

// Shows each part of the demo service and which one is broken right now.
export default function ServiceMap({ parts }) {
  const { website, cache, database } = parts ?? {
    website: { status: 'unknown' },
    cache: { status: 'unknown', usedPercent: 0 },
    database: { status: 'unknown' },
  };

  return (
    <div className="service-map">
      <Part name="Website" job="Shows products to customers" status={website.status} />
      <div className="service-map-links" aria-hidden="true">
        uses →
      </div>
      <div className="service-map-column">
        <Part name="Cache" job="Keeps pages fast" status={cache.status}>
          <div className="meter" aria-hidden="true">
            <div className="meter-fill" style={{ width: `${cache.usedPercent}%` }} />
          </div>
          <span className="muted">{cache.usedPercent}% used</span>
        </Part>
        <Part name="Database" job="Stores the products" status={database.status} />
      </div>
    </div>
  );
}

function Part({ name, job, status, children }) {
  return (
    <div className={`part part-${status}`}>
      <div className="part-title">
        <strong>{name}</strong>
        <span className="part-status">{STATUS_LABELS[status]}</span>
      </div>
      <span className="muted">{job}</span>
      {children}
    </div>
  );
}
