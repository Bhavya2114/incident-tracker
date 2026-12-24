import { useState } from 'react';
import { useAction } from '../hooks/useAction.js';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_INCIDENT = { title: '', description: '', service: '', severity: 'small', assignee: '' };

// Used for both creating and editing. The parent decides what happens on save.
export default function IncidentForm({ incident = EMPTY_INCIDENT, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    title: incident.title,
    description: incident.description,
    service: incident.service,
    severity: incident.severity,
    assignee: incident.assignee ?? '',
  });
  const { run, busy, error } = useAction(onSubmit);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    run(values);
  }

  // These props are the same for every field.
  function fieldProps(name) {
    return {
      id: name,
      name,
      value: values[name],
      onChange: handleChange,
      'aria-invalid': Boolean(error?.fields[name]),
      'aria-describedby': error?.fields[name] ? `${name}-error` : undefined,
    };
  }

  function renderFieldError(name) {
    if (!error?.fields[name]) return null;
    return (
      <p id={`${name}-error`} className="field-error">
        {error.fields[name]}
      </p>
    );
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <ErrorMessage error={error} />

      <div>
        <label htmlFor="title">Title</label>
        <input {...fieldProps('title')} required minLength={5} maxLength={100} />
        {renderFieldError('title')}
      </div>

      <div>
        <label htmlFor="description">What is happening?</label>
        <textarea {...fieldProps('description')} required maxLength={2000} rows={5} />
        {renderFieldError('description')}
      </div>

      <div className="form-row">
        <div>
          <label htmlFor="service">Service</label>
          <input {...fieldProps('service')} required maxLength={100} placeholder="payments" />
          {renderFieldError('service')}
        </div>
        <div>
          <label htmlFor="severity">Severity</label>
          <select {...fieldProps('severity')}>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="critical">Critical</option>
          </select>
          {renderFieldError('severity')}
        </div>
      </div>

      <div>
        <label htmlFor="assignee">Assignee (optional)</label>
        <input {...fieldProps('assignee')} maxLength={100} />
        {renderFieldError('assignee')}
      </div>

      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
