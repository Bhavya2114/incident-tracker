import { HeartPulse, LayoutDashboard, MessageSquare, Plus, Siren } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { useFetch } from '../hooks/useFetch.js';

const REFRESH_INTERVAL_MS = 5000;

const PAGES = [
  { path: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { path: '/incidents', label: 'Incidents', Icon: Siren },
  { path: '/service-health', label: 'Service health', Icon: HeartPulse },
  { path: '/messages', label: 'Messages', Icon: MessageSquare },
];

export default function Layout() {
  const { data } = useFetch('/messages', { refreshEvery: REFRESH_INTERVAL_MS });
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <div className="layout">
      <header className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Siren size={20} aria-hidden="true" />
          </span>
          Incident Tracker
        </Link>
        <nav className="nav">
          {PAGES.map(({ path, label, Icon }) => (
            <NavLink key={path} to={path} end>
              <Icon size={18} aria-hidden="true" />
              {label}
              {path === '/messages' && unreadCount > 0 && (
                <span className="unread-count">{unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <Link to="/incidents/new" className="button button-primary">
          <Plus size={18} aria-hidden="true" />
          Report incident
        </Link>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
