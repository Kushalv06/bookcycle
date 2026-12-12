// Small helpers used by many screens

// 120 -> "₹120",  -70 -> "-₹70"
export function money(amount) {
  const n = Number(amount) || 0;
  return (n < 0 ? '-' : '') + '₹' + Math.abs(n);
}

// "Due in 3 days" / "Overdue by 2 hours"
export function timeLeft(dueDate) {
  if (!dueDate) return '';
  const diff = Date.parse(dueDate) - Date.now();
  const abs = Math.abs(diff);
  const minutes = Math.floor(abs / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let text;
  if (days >= 1) text = days + (days === 1 ? ' day' : ' days');
  else if (hours >= 1) text = hours + (hours === 1 ? ' hour' : ' hours');
  else text = Math.max(minutes, 0) + (minutes === 1 ? ' minute' : ' minutes');

  return diff >= 0 ? `Due in ${text}` : `Overdue by ${text}`;
}

export function formatDate(iso) {
  return iso ? new Date(iso).toLocaleString() : '';
}
