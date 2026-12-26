import { Database, Globe, Zap } from 'lucide-react';

const STATUS_LABELS = { ok: 'Working', slow: 'Slow', full: 'Full', down: 'Down', unknown: 'Unknown' };

const UNKNOWN_PARTS = {
  website: { status: 'unknown' },
  cache: { status: 'unknown', usedPercent: 0 },
  database: { status: 'unknown' },
};

// Shows each part of the demo service and which one is broken right now.
export default function ServiceMap({ parts }) {
  const { website, cache, database } = parts ?? UNKNOWN_PARTS;

  return (
    <div className="service-map">
      <Part name="Website" Icon={Globe} job="Shows products to customers" status={website.status} />
      <Links cacheStatus={cache.status} databaseStatus={database.status} />
      <div className="service-map-column">
        <Part name="Cache" Icon={Zap} job="Keeps pages fast" status={cache.status}>
          <div className="meter" aria-hidden="true">
            <div className="meter-fill" style={{ width: `${cache.usedPercent}%` }} />
          </div>
          <span className="muted">{cache.usedPercent}% used</span>
        </Part>
        <Part name="Database" Icon={Database} job="Stores the products" status={database.status} />
      </div>
    </div>
  );
}

// The lines from the website to the two parts it uses. They move while a part works.
function Links({ cacheStatus, databaseStatus }) {
  return (
    <svg className="service-links" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">
      <path className={`link link-${cacheStatus}`} d="M0 50 C30 50 30 27 60 27" />
      <path className={`link link-${databaseStatus}`} d="M0 50 C30 50 30 80 60 80" />
    </svg>
  );
}

function Part({ name, Icon, job, status, children }) {
  return (
    <div className={`part part-${status}`}>
      <div className="part-title">
        <strong>
          <Icon size={18} aria-hidden="true" /> {name}
        </strong>
        <span className="part-status">{STATUS_LABELS[status]}</span>
      </div>
      <span className="muted">{job}</span>
      {children}
    </div>
  );
}
