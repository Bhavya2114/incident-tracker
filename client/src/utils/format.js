const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

export function formatTime(value) {
  return timeFormat.format(new Date(value));
}

export function formatDate(value) {
  return dateFormat.format(new Date(value));
}

// Example: 8100000 becomes "2 h 15 min".
export function formatDuration(milliseconds) {
  const totalMinutes = Math.round(milliseconds / 60000);
  if (totalMinutes < 1) return 'Under 1 min';

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
  if (hours > 0) return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
  return `${minutes} min`;
}

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
