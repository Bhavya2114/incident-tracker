import { Link, NavLink, Outlet } from 'react-router';
import { useFetch } from '../hooks/useFetch.js';

const REFRESH_INTERVAL_MS = 5000;

export default function Layout() {
  const { data } = useFetch('/messages', { refreshEvery: REFRESH_INTERVAL_MS });
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="brand">
            Incident Tracker
          </Link>
          <nav className="nav">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/incidents" end>
              Incidents
            </NavLink>
            <NavLink to="/service-health">Service health</NavLink>
            <NavLink to="/messages">
              Messages
              {unreadCount > 0 && <span className="unread-count">{unreadCount}</span>}
            </NavLink>
          </nav>
          <Link to="/incidents/new" className="button button-primary">
            Report incident
          </Link>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </>
  );
}
