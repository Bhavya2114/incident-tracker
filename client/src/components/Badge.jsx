import { capitalize } from '../utils/format.js';

// "value" is a severity or a status. Its colour comes from the matching CSS class.
export default function Badge({ value }) {
  return <span className={`badge badge-${value}`}>{capitalize(value)}</span>;
}
