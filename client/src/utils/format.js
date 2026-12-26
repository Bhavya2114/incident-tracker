const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

export function formatTime(value) {
  return timeFormat.format(new Date(value));
}

export function formatDate(value) {
  return dateFormat.format(new Date(value));
}

// Example: 65000 becomes "01:05".
export function formatClock(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts = [minutes, totalSeconds % 60].map((part) => String(part).padStart(2, '0'));
  return hours > 0 ? `${hours}:${parts.join(':')}` : parts.join(':');
}

// Examples: 8100000 becomes "2 h 15 min" and 12000 becomes "12 s".
export function formatDuration(milliseconds) {
  if (milliseconds < 60000) return `${Math.round(milliseconds / 1000)} s`;
  const totalMinutes = Math.round(milliseconds / 60000);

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
