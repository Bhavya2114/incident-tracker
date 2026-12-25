import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import IncidentDetailsPage from './pages/IncidentDetailsPage.jsx';
import IncidentListPage from './pages/IncidentListPage.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import NewIncidentPage from './pages/NewIncidentPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ServiceHealthPage from './pages/ServiceHealthPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="incidents" element={<IncidentListPage />} />
          <Route path="incidents/new" element={<NewIncidentPage />} />
          <Route path="incidents/:id" element={<IncidentDetailsPage />} />
          <Route path="service-health" element={<ServiceHealthPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
