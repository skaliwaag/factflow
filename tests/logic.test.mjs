// Unit tests for FactFlow's pure logic. Run: npm test
// No dependencies: uses Node's built-in test runner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, URL, Map, Number, String, Math, Date };
for (const f of ['core/util.js', 'modules/fec/logic.js']) {
  vm.runInNewContext(readFileSync(join(root, f), 'utf8'), ctx);
}
const FF = ctx.window.FF;
const L = FF.fecLogic;
// Objects made inside the vm sandbox come from another realm; copy them out before deepEqual.
const plain = (v) => JSON.parse(JSON.stringify(v));

// ── Name matching (equivalence classes: exact match, ambiguous match, no match)
test('picks Mitch McConnell over Jerry McConnell', () => {
  const results = [
    { name: 'MCCONNELL, JERRY', has_raised_funds: false, active_through: 2000 },
    { name: 'MCCONNELL, A. MITCHELL', has_raised_funds: true, active_through: 2026 },
  ];
  assert.equal(L.pickCandidate(results, 'McConnell').name, 'MCCONNELL, A. MITCHELL');
});

test('every typed word must match: "Donald Trump" finds TRUMP, DONALD J.', () => {
  const results = [{ name: 'TRUMP, DONALD J.', has_raised_funds: true, active_through: 2024 },
                   { name: 'DONALD, JOHN', has_raised_funds: true, active_through: 2026 }];
  assert.equal(L.pickCandidate(results, 'Donald Trump').name, 'TRUMP, DONALD J.');
});

test('returns null instead of guessing when nothing matches', () => {
  assert.equal(L.pickCandidate([{ name: 'SMITH, JANE' }], 'Sanders'), null);
  assert.equal(L.pickCandidate([{ name: 'SMITH, JANE' }], '   '), null);
});

test('FEC names display as First Last', () => {
  assert.equal(L.displayFromFec('SANDERS, BERNARD'), 'Bernard Sanders');
  assert.equal(L.displayFromFec('MCCONNELL, MITCH'), 'Mitch McConnell');
});

// ── Money formatting (boundary values at $1K, $1M, $1B, and bad input)
test('formats money at each boundary', () => {
  assert.equal(FF.fmtMoney(999), '$999');
  assert.equal(FF.fmtMoney(1000), '$1K');
  assert.equal(FF.fmtMoney(1_000_000), '$1.0M');
  assert.equal(FF.fmtMoney(1_000_000_000), '$1.0B');
  assert.equal(FF.fmtMoney(null), 'n/a');
  assert.equal(FF.fmtMoney('abc'), 'n/a');
});

test('decimal strings from the API keep their decimal point', () => {
  // FEC sends some amounts as strings like "3020902.11".
  assert.equal(FF.fmtMoney('3020902.11'), '$3.0M');
  assert.equal(FF.fmtMoney(27.5), '$28');
});

// ── Security
test('escapes HTML so API text cannot inject markup', () => {
  assert.equal(FF.esc('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
});

test('safeUrl allows https and rejects javascript: links', () => {
  assert.equal(FF.safeUrl('https://www.fec.gov/'), 'https://www.fec.gov/');
  assert.equal(FF.safeUrl('javascript:alert(1)'), null);
});

// ── Data quality
test('flags a finished cycle whose FEC data stops early', () => {
  const today = new Date('2026-11-16');
  assert.equal(L.isStale(2024, '2024-08-08', today), true);   // Trump 2024 case
  assert.equal(L.isStale(2024, '2024-12-31', today), false);
  assert.equal(L.isStale(2030, '2026-09-30', today), false);  // cycle still running
});

test('two-year period is named for its even year', () => {
  assert.equal(L.twoYearPeriod(new Date('2025-03-01')), 2026);
  assert.equal(L.twoYearPeriod(new Date('2026-11-16')), 2026);
});

// ── US-10: PAC list
test('PAC list sums by committee, skips memos and transfers, sorts largest first', () => {
  const rows = [
    { contributor_id: 'C1', contributor_name: 'TEACHERS PAC', contribution_receipt_amount: 2500, line_number: '11C' },
    { contributor_id: 'C1', contributor_name: 'TEACHERS PAC', contribution_receipt_amount: 2500, line_number: '11C' },
    { contributor_id: 'C2', contributor_name: 'BANKERS PAC', contribution_receipt_amount: 1000, line_number: '11C' },
    { contributor_id: 'C3', contributor_name: 'MY VICTORY FUND', contribution_receipt_amount: 90000, line_number: '12' },
    { contributor_id: 'C4', contributor_name: 'MEMO LINE', contribution_receipt_amount: 5000, line_number: '11C', memoed_subtotal: true },
  ];
  const out = L.aggregatePacs(rows, 8);
  assert.deepEqual(plain(out.map((p) => [p.name, p.total])), [['TEACHERS PAC', 5000], ['BANKERS PAC', 1000]]);
});

test('PAC list is empty, not an error, when there are no PAC gifts', () => {
  assert.deepEqual(plain(L.aggregatePacs([], 8)), []);
  assert.deepEqual(plain(L.aggregatePacs(undefined, 8)), []);
});
