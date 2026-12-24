import { useNavigate } from 'react-router';
import { createIncident } from '../api/incidents.js';
import IncidentForm from '../components/IncidentForm.jsx';

export default function NewIncidentPage() {
  const navigate = useNavigate();

  async function handleSubmit(values) {
    const { incident } = await createIncident(values);
    navigate(`/incidents/${incident._id}`);
  }

  return (
    <>
      <h1>Report an incident</h1>
      <IncidentForm
        submitLabel="Create incident"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/incidents')}
      />
    </>
  );
}
