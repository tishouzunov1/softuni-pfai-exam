import { calculateFunnel } from './calculator.js';
import { messages, createFormatters } from './i18n.js';

const $ = id => document.getElementById(id);
const fields = { revenue: $('revenue'), orderValue: $('order-value'), start: $('start-date'), end: $('end-date'), leadRate: $('lead-rate'), prospectRate: $('prospect-rate') };
const series = ['prospects', 'leads', 'customers'];
const colors = { prospects: '#646e7d', leads: '#818b9b', customers: '#b5bdcb' };
let language = 'en';
let formatters = createFormatters(language);
let currency = 'USD';
let result;
let announceTimer;
const t = key => messages[language][key];
const number = value => formatters.number(value);
const percent = value => formatters.percent(value);
const date = (value, options = {}) => formatters.date(value, options);
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function readState() {
  return Object.fromEntries(Object.entries(fields).map(([key, element]) => [key, element.type === 'date' ? element.value : element.value === '' ? NaN : Number(element.value)]));
}

function localize() {
  formatters = createFormatters(language);
  document.documentElement.lang = language;
  document.title = `LeadPredictor — ${t('pageTitle')}`;
  document.querySelector('.brand').setAttribute('aria-label', t('homeLabel'));
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  for (const option of $('currency').options) option.textContent = t('currencies')[option.value];
  const symbol = formatters.currencySymbol(currency);
  document.querySelectorAll('.currency-symbol').forEach(element => {
    element.textContent = symbol;
    element.classList.toggle('wide-symbol', symbol.length > 1);
  });
  $('language-flag').innerHTML = language === 'bg'
    ? '<path fill="#fff" d="M0 0h20v13H0z"/><path fill="#669981" d="M0 4h20v5H0z"/><path fill="#bd6b72" d="M0 9h20v4H0z"/>'
    : language === 'es'
      ? '<path fill="#aa5260" d="M0 0h20v13H0z"/><path fill="#e6c46c" d="M0 3h20v7H0z"/>'
      : '<path fill="#fff" d="M0 0h20v13H0z"/><path stroke="#c96d80" d="M0 .5h20M0 2.5h20M0 4.5h20M0 6.5h20M0 8.5h20M0 10.5h20M0 12.5h20"/><path fill="#536985" d="M0 0h9v7H0z"/><path stroke="#fff" stroke-dasharray="1 1" d="M1 1.5h7M1 3.5h7M1 5.5h7"/>';
  $('chart').setAttribute('aria-label', t('chartLabel'));
}

function renderErrors(errors) {
  const mapping = { revenue: ['revenue-error', ['revenue']], orderValue: ['order-error', ['orderValue']], dates: ['date-error', ['start', 'end']] };
  for (const [key, [errorId, inputKeys]] of Object.entries(mapping)) {
    $(errorId).hidden = !errors[key];
    $(errorId).textContent = errors[key] ? t(errors[key]) : '';
    for (const inputKey of inputKeys) fields[inputKey].setAttribute('aria-invalid', String(Boolean(errors[key])));
  }
}

function update() {
  const state = readState();
  for (const input of [fields.start, fields.end]) {
    const formatted = formatters.campaignDate(input.value);
    $(`${input.id}-display`).textContent = formatted || '—';
    input.title = formatted;
  }
  result = calculateFunnel(state);
  hideTooltip();
  for (const [key, id] of [['leadRate', 'lead-rate'], ['prospectRate', 'prospect-rate']]) {
    $(`${id}-output`).textContent = formatters.rate(state[key] / 100);
    fields[key].style.setProperty('--fill', `${(state[key] - 1) / 99 * 100}%`);
    fields[key].setAttribute('aria-valuetext', percent(state[key] / 100));
  }
  renderErrors(result.errors || {});
  for (const key of series) {
    const value = result.valid ? number(result[key]) : '—';
    $(`${key}-value`).textContent = value;
    $(`${key}-value`).classList.toggle('large-number', value.length > 8);
    $(`${key}-value`).title = value;
    $(`${key}-percent`).textContent = result.valid ? percent(result[key] / result.prospects) : '—';
    $(`${key}-progress`).style.width = result.valid ? `${result[key] / result.prospects * 100}%` : '0%';
  }
  if (result.valid) {
    renderChart();
  } else {
    $('chart').innerHTML = `<div class="chart-empty">${t('invalid')}</div>`;
  }
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { $('live-results').textContent = result.valid ? series.map(key => `${number(result[key])} ${t(key)}`).join(', ') : t('invalid'); }, 250);
}

function renderChart() {
  if (!result?.valid) return;
  const width = Math.max(100, $('chart').clientWidth);
  const left = 27, right = 16, top = 18, bottom = 45;
  const rowHeight = Math.max(32, ($('chart').clientHeight - top - bottom) / result.months.length);
  const height = top + rowHeight * result.months.length + bottom;
  const plotWidth = width - left - right;
  // Keep the final bar at the chart edge, as in the reference. Tick density
  // adapts to narrow screens while the underlying cumulative targets stay intact.
  const tickCount = width < 300 ? 3 : 6;
  const rawStep = result.prospects / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, rawStep)));
  const step = Math.max(1, Math.round(rawStep / magnitude) * magnitude);
  const ticks = Array.from({ length: Math.floor(result.prospects / step) + 1 }, (_, index) => index * step);
  const axisMaximum = result.prospects;
  const shortNumber = value => formatters.compact(value);
  const grid = ticks.map(tick => {
    const x = left + tick / axisMaximum * plotWidth;
    const label = `${shortNumber(tick)}${width >= 400 ? ` ${t('people')}` : ''}`;
    return `<line x1="${x}" y1="${top}" x2="${x}" y2="${height - bottom + 8}" stroke="#384352" stroke-width=".7"/><text x="${x}" y="${height - bottom + 22}" fill="#f0f1f3" font-size="9" text-anchor="middle">${escape(label)}</text>`;
  }).join('');
  const rows = result.months.map((month, index) => {
    const y = top + index * rowHeight;
    const label = `${t('month')} ${index + 1}, ${date(month.start, { year: 'numeric' })} – ${date(month.end, { year: 'numeric' })}. ${series.map(key => `${t(key)}: ${number(month[key])}`).join(', ')}`;
    const bars = series.map((key, level) => `<rect x="${left}" y="${y + 7 + level * 3}" width="${Math.max(1, month[key] / axisMaximum * plotWidth)}" height="${Math.max(6, rowHeight - 6 - level * 6)}" fill="${colors[key]}"/>`).join('');
    const middle = y + rowHeight / 2 + 4;
    return `<g class="chart-row" data-index="${index}" tabindex="0" role="img" aria-label="${escape(label)}"><rect class="row-highlight" x="1" y="${y + 1}" width="${width - 2}" height="${rowHeight - 2}"/><line x1="${left - 5}" y1="${middle}" x2="${width - right}" y2="${middle}" stroke="#384352" stroke-width=".7"/><text x="${left - 7}" y="${middle + 3}" fill="#f0f1f3" font-size="10" text-anchor="end">${index + 1}</text>${bars}</g>`;
  }).join('');
  const axisY = top + (height - top - bottom) / 2;
  $('chart').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${escape(t('chartLabel'))}">${grid}${rows}<text transform="translate(10 ${axisY}) rotate(-90)" fill="#f0f1f3" font-size="10" text-anchor="middle">${t('monthsAxis')}</text></svg>`;
}

function hideTooltip() { $('chart-tooltip').hidden = true; }
function showTooltip(row, event) {
  if (!result?.valid) return;
  const index = Number(row.dataset.index);
  const month = result.months[index];
  const tooltip = $('chart-tooltip');
  tooltip.innerHTML = `<strong>${t('month')} #${index + 1}</strong><div class="tooltip-date">${date(month.start)} – ${date(month.end)}</div>${series.map(key => `<div class="tooltip-stat"><span>${t(key)}:</span><b>${number(month[key])}</b></div>`).join('')}`;
  tooltip.hidden = false;
  const rect = row.getBoundingClientRect();
  const x = event?.clientX ?? rect.left + rect.width / 2;
  const y = event?.clientY ?? rect.top + rect.height / 2;
  tooltip.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - tooltip.offsetWidth - 8))}px`;
  tooltip.style.top = `${Math.max(8, Math.min(y + 16, window.innerHeight - tooltip.offsetHeight - 8))}px`;
}

Object.values(fields).forEach(element => element.addEventListener('input', update));
// The actual date inputs remain focusable and keep their native ISO values.
// Pointer/Enter/Space opens the calendar; typing reveals the native segmented
// editor so keyboard users can see and edit incomplete dates without parsing text.
for (const input of [fields.start, fields.end]) {
  const control = input.closest('.date-control');
  control.classList.add('is-enhanced');
  const openCalendar = () => {
    if (typeof input.showPicker === 'function') {
      try { input.showPicker(); return; } catch { /* Fall back to the native editor. */ }
    }
    control.classList.add('is-editing');
  };
  input.addEventListener('click', () => {
    if (!control.classList.contains('is-editing')) openCalendar();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ' || (event.altKey && event.key === 'ArrowDown')) {
      event.preventDefault();
      openCalendar();
    } else if (/^[0-9]$/.test(event.key) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Backspace', 'Delete'].includes(event.key)) {
      control.classList.add('is-editing');
    }
  });
  input.addEventListener('blur', () => control.classList.remove('is-editing'));
  input.addEventListener('change', update);
}
$('calculator-form').addEventListener('submit', event => event.preventDefault());
$('language').addEventListener('change', event => { language = event.target.value; localize(); update(); });
$('currency').addEventListener('change', event => { currency = event.target.value; localize(); update(); });
$('chart').addEventListener('pointermove', event => { const row = event.target.closest('.chart-row'); if (row) showTooltip(row, event); else hideTooltip(); });
$('chart').addEventListener('pointerleave', hideTooltip);
$('chart').addEventListener('focusin', event => { const row = event.target.closest('.chart-row'); if (row) showTooltip(row); });
$('chart').addEventListener('focusout', hideTooltip);
$('chart').addEventListener('click', event => { const row = event.target.closest('.chart-row'); if (row) showTooltip(row, event); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTooltip(); });
document.addEventListener('pointerdown', event => { if (!event.target.closest('.chart-row')) hideTooltip(); });
window.addEventListener('scroll', hideTooltip, true);
let previousSize = '';
new ResizeObserver(entries => {
  const { width, height } = entries[0].contentRect;
  const size = `${Math.round(width)}:${Math.round(height)}`;
  if (size !== previousSize) { previousSize = size; hideTooltip(); renderChart(); }
}).observe($('chart'));
localize();
update();
