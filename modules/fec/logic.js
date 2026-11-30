// FactFlow modules/fec/logic.js
// Pure functions for the Money tab: no network, no DOM. Kept separate from
// module.js so they can be unit tested in Node (see tests/).

(function () {
  const FF = (window.FF = window.FF || {});

  function titleCase(s) {
    return String(s || '').toLowerCase()
      .replace(/\b[a-z]/g, (c) => c.toUpperCase())
      .replace(/\bMc([a-z])/g, (_, c) => `Mc${c.toUpperCase()}`); // McConnell, not Mcconnell
  }

  // FEC names look like "TRUMP, DONALD J." or "SANDERS, BERNARD"
  function displayFromFec(name) {
    const [last, first] = String(name || '').split(',').map((s) => s.trim());
    return first ? `${titleCase(first)} ${titleCase(last)}` : titleCase(name);
  }

  // Pick the right person from FEC search results. Every word typed must
  // appear in the name; then people who actually raised money, and were
  // active most recently, win. This is what fixed "McConnell" returning Jerry
  // instead of Mitch. Returns null rather than guessing.
  function pickCandidate(results, query) {
    const tokens = FF.normalizeName(query).split(' ').filter(Boolean);
    if (!tokens.length) return null;
    const scored = (results || [])
      .filter((r) => {
        const n = FF.normalizeName(r.name);
        return tokens.every((t) => n.includes(t));
      })
      .map((r) => ({ r, score: (r.has_raised_funds ? 1000 : 0) + (r.active_through || 0) }))
      .sort((a, b) => b.score - a.score);
    return scored[0] ? scored[0].r : null;
  }

  // FEC itemizes by two-year period, named for its even year (2025-26 = 2026).
  function twoYearPeriod(date) {
    const y = (date || new Date()).getFullYear();
    return y % 2 === 0 ? y : y + 1;
  }

  // A finished cycle whose FEC summary stops before the year ends is likely
  // incomplete (seen with Trump 2024: the summary stops in August 2024).
  function isStale(cycle, coverageEnd, today) {
    if (!cycle || !coverageEnd) return false;
    const thisYear = (today || new Date()).getFullYear();
    return cycle < thisYear && String(coverageEnd).slice(0, 10) < `${cycle}-12-01`;
  }

  // US-10: turn FEC itemized receipts from committees into a ranked list of
  // PACs. Skips memo lines (already counted elsewhere) and transfers between
  // the candidate's own committees, which are not outside PAC money.
  function aggregatePacs(rows, limit) {
    const totals = new Map();
    for (const r of rows || []) {
      if (r.memoed_subtotal === true || r.memo_code === 'X') continue;
      const line = String(r.line_number || '');
      if (line && !/11B|11C|17B|17C/.test(line)) continue;
      const amount = Number(r.contribution_receipt_amount) || 0;
      if (amount <= 0) continue;
      const name = String(r.contributor_name || 'Unnamed committee').trim();
      const key = r.contributor_id || name.toUpperCase();
      const prev = totals.get(key) || { name, total: 0 };
      prev.total += amount;
      totals.set(key, prev);
    }
    return [...totals.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, limit || 8);
  }

  FF.fecLogic = { titleCase, displayFromFec, pickCandidate, twoYearPeriod, isStale, aggregatePacs };
})();
