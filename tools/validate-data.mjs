// Validates modules/legal-record/data.js before a release.
// Usage: node tools/validate-data.mjs        (exit code 1 on errors)
// Errors block release. Warnings flag records that need a human look.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(root, 'modules/legal-record/data.js'), 'utf8'), ctx);
const D = ctx.window.FF.data.legalRecord;

const errors = [];
const warnings = [];
const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const STALE_DAYS = 90;
const today = new Date();

const catIds = new Set(D.categories.map((c) => c.id));
const statusIds = new Set(Object.keys(D.statuses));
const recordIds = new Set();
const aliasOwners = new Map();

// Owner preference: no em dashes in user-facing text.
const EM_DASH = /\u2014/;

function checkText(where, value) {
  if (typeof value === 'string' && EM_DASH.test(value)) warnings.push(`${where}: contains an em dash`);
}

for (const p of D.people) {
  for (const a of [p.name, ...(p.aliases || []), ...(p.shortAliases || [])]) {
    const k = a.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (aliasOwners.has(k) && aliasOwners.get(k) !== p.id) errors.push(`alias "${a}" used by ${aliasOwners.get(k)} and ${p.id}`);
    aliasOwners.set(k, p.id);
  }

  for (const r of p.records) {
    const at = `${p.id}/${r.id}`;
    if (recordIds.has(r.id)) errors.push(`${at}: duplicate record id`);
    recordIds.add(r.id);

    for (const f of ['id', 'category', 'title', 'caseName', 'court', 'summary', 'outcome', 'response', 'status', 'verified']) {
      if (!r[f]) errors.push(`${at}: missing ${f}`);
      checkText(`${at}.${f}`, r[f]);
    }
    if (!catIds.has(r.category)) errors.push(`${at}: unknown category "${r.category}"`);
    if (!statusIds.has(r.status)) errors.push(`${at}: unknown status "${r.status}"`);
    if (!DATE.test(r.verified)) errors.push(`${at}: bad verified date "${r.verified}"`);

    if (!Array.isArray(r.sources) || r.sources.length === 0) errors.push(`${at}: needs at least one source`);
    for (const s of r.sources || []) {
      if (!/^https:\/\//.test(s.url)) errors.push(`${at}: source must be https (${s.url})`);
      if (!s.label) errors.push(`${at}: source missing label`);
      if (/wikipedia\.org/.test(s.url)) warnings.push(`${at}: relies on Wikipedia, replace with a primary or news source`);
    }

    let prev = '';
    for (const [date, event] of r.history || []) {
      if (!DATE.test(date)) errors.push(`${at}: bad history date "${date}"`);
      if (date < prev) errors.push(`${at}: history out of order at ${date}`);
      prev = date;
      checkText(`${at}.history`, event);
    }

    const ageDays = (today - new Date(r.verified)) / 86_400_000;
    if (r.status === 'on-appeal' && ageDays > STALE_DAYS) warnings.push(`${at}: on appeal and not verified in ${Math.floor(ageDays)} days`);
    if (r.needsReview) warnings.push(`${at}: ${r.needsReview}`);
    if (/not yet sourced/i.test(r.response)) warnings.push(`${at}: subject's position not yet sourced`);
  }
}

const total = D.people.reduce((n, p) => n + p.records.length, 0);
console.log(`Legal record dataset v${D.datasetVersion}: ${D.people.length} person(s), ${total} records`);
warnings.forEach((w) => console.log(`  warn  ${w}`));
errors.forEach((e) => console.log(`  ERROR ${e}`));
console.log(errors.length ? `\n${errors.length} error(s). Fix before release.` : '\nNo errors.');
process.exit(errors.length ? 1 : 0);
