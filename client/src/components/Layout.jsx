import { Link, NavLink, Outlet } from 'react-router';

export default function Layout() {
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
