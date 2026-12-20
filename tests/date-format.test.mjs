import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCampaignDate, createFormatters } from '../src/i18n.js';

test('English campaign dates exactly match the reference format', () => {
  assert.equal(formatCampaignDate('2026-05-08', 'en'), '08-May-2026');
  assert.equal(formatCampaignDate('2026-11-04', 'en'), '04-Nov-2026');
  assert.equal(createFormatters('en').campaignDate('2026-01-01'), '01-Jan-2026');
});

test('all English months use readable abbreviations and zero-padded days', () => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  months.forEach((month, index) => {
    const iso = `2026-${String(index + 1).padStart(2, '0')}-09`;
    assert.equal(formatCampaignDate(iso, 'en'), `09-${month}-2026`);
  });
});

test('Bulgarian uses textual month abbreviations rather than numeric Intl months', () => {
  const months = ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'];
  months.forEach((month, index) => {
    const iso = `2026-${String(index + 1).padStart(2, '0')}-04`;
    assert.equal(createFormatters('bg').campaignDate(iso), `04-${month}-2026`);
  });
  assert.equal(formatCampaignDate('2026-05-08', 'bg'), '08-май-2026');
});

test('Spanish keeps day-month-year order with localized month abbreviations', () => {
  assert.equal(createFormatters('es').campaignDate('2026-01-08'), '08-ene-2026');
  assert.equal(formatCampaignDate('2026-05-08', 'es'), '08-may-2026');
  assert.equal(formatCampaignDate('2026-11-04', 'es'), '04-nov-2026');
  assert.equal(formatCampaignDate('2026-09-01', 'es'), '01-sept-2026');
});

test('empty, partial and impossible dates never display a normalized or stale date', () => {
  for (const invalid of ['', null, undefined, '2026-05', '2026-5-8', '08-May-2026', '2026-02-29', '2026-04-31', '2026-13-01', '2026-00-01', '2026-05-00', '2026-05-08T00:00:00Z']) {
    assert.equal(formatCampaignDate(invalid, 'en'), '', String(invalid));
  }
});

test('leap days and supported boundary years retain their exact date', () => {
  assert.equal(formatCampaignDate('2028-02-29', 'en'), '29-Feb-2028');
  assert.equal(formatCampaignDate('2000-01-01', 'en'), '01-Jan-2000');
  assert.equal(formatCampaignDate('2100-12-31', 'en'), '31-Dec-2100');
});

test('formatting is stable across host time zones and does not change ISO values', () => {
  const previous = process.env.TZ;
  const iso = '2026-01-01';
  try {
    for (const zone of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
      process.env.TZ = zone;
      assert.equal(formatCampaignDate(iso, 'en'), '01-Jan-2026', zone);
      assert.equal(formatCampaignDate(iso, 'bg'), '01-яну-2026', zone);
      assert.equal(formatCampaignDate(iso, 'es'), '01-ene-2026', zone);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
  assert.equal(iso, '2026-01-01');
});
