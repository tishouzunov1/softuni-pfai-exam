export const DEFAULTS = Object.freeze({ revenue: 10000, orderValue: 1000, leadRate: 40, prospectRate: 20, start: '2026-05-08', end: '2026-11-04' });
const DAY = 86_400_000;

export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

// Anchor each period to the original day, clamping to the last day of shorter months.
export function addMonths(date, count) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return first;
}

export function validate(state) {
  const errors = {};
  for (const key of ['revenue', 'orderValue']) {
    if (!Number.isFinite(state[key]) || state[key] < 0.01 || state[key] > 1e12) errors[key] = 'moneyError';
  }
  for (const key of ['leadRate', 'prospectRate']) {
    if (!Number.isFinite(state[key]) || state[key] < 1 || state[key] > 100) errors[key] = 'rateError';
  }
  const start = parseDate(state.start);
  const end = parseDate(state.end);
  if (!start || !end || state.start < '2000-01-01' || state.end > '2100-12-31') errors.dates = 'dateError';
  else if (end < start) errors.dates = 'dateOrderError';
  else if (end >= addMonths(start, 24)) errors.dates = 'dateLengthError';
  return errors;
}

// Avoid rounding an exact mathematical integer up because of floating-point noise.
const ceilPeople = value => Math.ceil(value - Math.min(1e-7, Number.EPSILON * Math.max(1, value) * 4));

export function calculateFunnel(state) {
  const errors = validate(state);
  if (Object.keys(errors).length) return { valid: false, errors };
  const customers = ceilPeople(state.revenue / state.orderValue);
  const leads = ceilPeople(customers * 100 / state.leadRate);
  const prospects = ceilPeople(leads * 100 / state.prospectRate);
  if (![customers, leads, prospects].every(Number.isSafeInteger)) return { valid: false, errors: { revenue: 'sizeError' } };
  const start = parseDate(state.start);
  const end = parseDate(state.end);
  const endExclusive = new Date(end.getTime() + DAY);
  const days = Math.round((endExclusive - start) / DAY);
  const months = [];
  for (let index = 0; index < 24; index++) {
    const periodStart = addMonths(start, index);
    if (periodStart >= endExclusive) break;
    const periodEnd = new Date(Math.min(addMonths(start, index + 1).getTime(), endExclusive.getTime()));
    const fraction = (periodEnd - start) / (endExclusive - start);
    months.push({ start: periodStart, end: new Date(periodEnd.getTime() - DAY), prospects: ceilPeople(prospects * fraction), leads: ceilPeople(leads * fraction), customers: ceilPeople(customers * fraction) });
  }
  return { valid: true, customers, leads, prospects, days, months, revenue: state.revenue, orderValue: state.orderValue };
}

export function axisScale(maximum) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, maximum / 5)));
  const raw = maximum / 5 / magnitude;
  const step = Math.max(1, ([1, 2, 2.5, 5, 10].find(n => n >= raw) || 10) * magnitude);
  const max = Math.ceil(maximum / step) * step;
  return { max, ticks: Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step) };
}
