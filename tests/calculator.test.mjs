import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, calculateFunnel, parseDate, addMonths, axisScale } from '../src/calculator.js';

test('reference example produces 125 prospects, 25 leads and 10 customers', () => {
  const result = calculateFunnel(DEFAULTS);
  assert.equal(result.valid, true);
  assert.deepEqual([result.prospects, result.leads, result.customers], [125, 25, 10]);
  assert.equal(result.months.length, 6);
  assert.equal(result.days, 181);
  assert.equal(result.months.at(-1).prospects, 125);
});
test('rounds each stage up so every target is achievable', () => {
  const result = calculateFunnel({ ...DEFAULTS, revenue: 10501, orderValue: 1000, leadRate: 33, prospectRate: 17 });
  assert.deepEqual([result.customers, result.leads, result.prospects], [11, 34, 200]);
  assert.ok(result.customers * 1000 >= 10501);
});
test('decimal arithmetic does not invent an extra customer', () => {
  assert.equal(calculateFunnel({ ...DEFAULTS, revenue: 0.07, orderValue: 0.01 }).customers, 7);
  assert.equal(calculateFunnel({ ...DEFAULTS, revenue: 0.29, orderValue: 0.01 }).customers, 29);
});
test('response rate endpoints are valid and preserve funnel ordering', () => {
  const full = calculateFunnel({ ...DEFAULTS, leadRate: 100, prospectRate: 100 });
  assert.deepEqual([full.customers, full.leads, full.prospects], [10, 10, 10]);
  assert.equal(calculateFunnel({ ...DEFAULTS, leadRate: 1, prospectRate: 1 }).prospects, 100000);
});
test('invalid amounts and rates produce errors, never infinite results', () => {
  for (const key of ['revenue', 'orderValue']) for (const value of [0, -1, NaN, Infinity, 0.001, 1e13]) {
    assert.equal(calculateFunnel({ ...DEFAULTS, [key]: value }).valid, false, `${key}: ${value}`);
  }
  for (const key of ['leadRate', 'prospectRate']) for (const value of [0, -1, NaN, Infinity, 101]) {
    assert.equal(calculateFunnel({ ...DEFAULTS, [key]: value }).valid, false);
  }
});
test('unsafe integer results are rejected', () => {
  const result = calculateFunnel({ ...DEFAULTS, revenue: 1e12, orderValue: 0.01, leadRate: 1, prospectRate: 1 });
  assert.equal(result.valid, false);
  assert.equal(result.errors.revenue, 'sizeError');
});
test('dates validate leap years, order, supported range and maximum duration', () => {
  assert.equal(parseDate('2026-02-29'), null);
  assert.equal(parseDate('2026-13-01'), null);
  assert.ok(parseDate('2028-02-29'));
  for (const update of [{ start: '' }, { end: '' }, { end: '2026-05-07' }, { start: '1999-01-01' }, { end: '2101-01-01' }, { end: '2028-05-08' }]) {
    assert.equal(calculateFunnel({ ...DEFAULTS, ...update }).valid, false);
  }
  assert.equal(calculateFunnel({ ...DEFAULTS, end: '2028-05-07' }).months.length, 24);
});
test('a same-day campaign has one complete target', () => {
  const result = calculateFunnel({ ...DEFAULTS, end: DEFAULTS.start });
  assert.equal(result.days, 1);
  assert.equal(result.months.length, 1);
  assert.equal(result.months[0].prospects, result.prospects);
});
test('month-end anchoring does not drift and leap days are retained', () => {
  const start = parseDate('2028-01-31');
  assert.equal(addMonths(start, 1).toISOString().slice(0, 10), '2028-02-29');
  assert.equal(addMonths(start, 2).toISOString().slice(0, 10), '2028-03-31');
  const result = calculateFunnel({ ...DEFAULTS, start: '2028-01-31', end: '2028-03-30' });
  assert.equal(result.months.length, 2);
  assert.equal(result.days, 60);
  assert.equal(result.months[0].end.toISOString().slice(0, 10), '2028-02-28');
});
test('monthly targets are monotonic, proportional to days, and end at exact totals', () => {
  const result = calculateFunnel(DEFAULTS);
  assert.equal(result.months[0].prospects, Math.ceil(125 * 31 / 181));
  for (const key of ['prospects', 'leads', 'customers']) {
    result.months.forEach((month, index) => {
      assert.ok(month[key] >= (result.months[index - 1]?.[key] || 0));
      assert.ok(month[key] <= result[key]);
    });
    assert.equal(result.months.at(-1)[key], result[key]);
  }
});
test('axis scales include the total and readable ticks for small and large plans', () => {
  for (const value of [1, 2, 7, 10, 125, 1000, 100000, 1e14]) {
    const scale = axisScale(value);
    assert.ok(scale.max >= value);
    assert.equal(scale.ticks[0], 0);
    assert.equal(scale.ticks.at(-1), scale.max);
    assert.ok(scale.ticks.length <= 6);
  }
});
