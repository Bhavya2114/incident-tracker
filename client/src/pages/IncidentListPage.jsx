import { useSearchParams } from 'react-router';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentTable from '../components/IncidentTable.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { capitalize } from '../utils/format.js';

const FILTERS = [
  { name: 'severity', allLabel: 'All severities', values: ['small', 'medium', 'critical'] },
  { name: 'status', allLabel: 'All statuses', values: ['open', 'investigating', 'resolved'] },
];

export default function IncidentListPage() {
  // The search, filters and page live in the URL, so refresh, back and shared links all work.
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const { data, error, reload } = useFetch(`/incidents?${searchParams}`);

  function handleSearch(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('search').trim();
    updateParams({ search: text, page: '' });
  }

  // Empty values are removed from the URL.
  function updateParams(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setSearchParams(next);
  }

  return (
    <>
      <h1>Incidents</h1>

      <form className="toolbar" role="search" onSubmit={handleSearch}>
        <input
          key={search}
          type="search"
          name="search"
          defaultValue={search}
          maxLength={100}
          placeholder="Search title, description or service"
          aria-label="Search incidents"
        />
        <button type="submit" className="button">
          Search
        </button>
        {FILTERS.map(({ name, allLabel, values }) => (
          <select
            key={name}
            aria-label={`Filter by ${name}`}
            value={searchParams.get(name) ?? ''}
            onChange={(event) => updateParams({ [name]: event.target.value, page: '' })}
          >
            <option value="">{allLabel}</option>
            {values.map((value) => (
              <option key={value} value={value}>
                {capitalize(value)}
              </option>
            ))}
          </select>
        ))}
      </form>

      <ErrorMessage error={error} onRetry={reload} />
      {!data && !error && <p>Loading…</p>}
      {data && <Results data={data} onPageChange={(page) => updateParams({ page: String(page) })} />}
    </>
  );
}

function Results({ data, onPageChange }) {
  const { incidents, pagination } = data;
  const { page, total, totalPages } = pagination;

  if (total === 0) {
    return <p className="card muted">No incidents found.</p>;
  }

  return (
    <>
      <IncidentTable incidents={incidents} />
      <div className="pagination">
        <button
          type="button"
          className="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.min(page - 1, totalPages))}
        >
          Previous
        </button>
        <span>
          Page {page} of {totalPages} ({total} {total === 1 ? 'incident' : 'incidents'})
        </span>
        <button
          type="button"
          className="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
