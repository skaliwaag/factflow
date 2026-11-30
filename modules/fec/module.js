// FactFlow modules/fec/module.js
// "Money" tab: FEC candidate lookup and totals, with optional Congress.gov
// enrichment when a key is present. (OpenSecrets code removed in v0.2.1:
// OpenSecrets discontinued its API on 2025-04-15.)
// Ported from the v9 content.js. Changes from v9:
//   - all API text is escaped before rendering
//   - office "P" now renders as President (v9 labeled everyone Senator or Representative)
//   - cycle label comes from the data instead of a hardcoded "2024"
//   - multi-word queries match on every token, so "Donald Trump" finds "TRUMP, DONALD J."
//   - known people (from any dataset) skip search and fetch by FEC candidate ID

(function () {
  const FF = window.FF;
  const esc = FF.esc;
  const fmt = FF.fmtMoney;

  // ── API KEYS ───────────────────────────────────────────────────────────────
  // Keys live in config.js (not in Git). Copy config.example.js to config.js
  // and paste your keys there.
  const CFG = FF.config || {};
  const FEC_KEY          = CFG.FEC_KEY || 'PASTE_FEC_KEY_HERE';
  const CONGRESS_GOV_KEY = CFG.CONGRESS_GOV_KEY || 'PASTE_CONGRESS_KEY_HERE';
  // ───────────────────────────────────────────────────────────────────────────

  // If no key was pasted, fall back to the public demo key (rate-limited).
  const FEC_API_KEY = FEC_KEY.startsWith('PASTE_') ? 'DEMO_KEY' : FEC_KEY;

  const CONGRESS_BASE = 'https://api.congress.gov/v3';
  const FEC_BASE = 'https://api.open.fec.gov/v1';

  const OFFICE = { S: 'Senate', H: 'House', P: 'President' };

  const L = FF.fecLogic;
  const displayFromFec = L.displayFromFec;

  function normalizeCandidate(c) {
    return {
      fec_candidate_id: c.candidate_id,
      name: displayFromFec(c.name),
      last_name: String(c.name || '').split(',')[0].trim(),
      party: c.party || 'n/a',
      state: c.state || 'n/a',
      office: c.office,
      incumbent: c.incumbent_challenge === 'I',
    };
  }

  // ── STEP 1: FIND THE CANDIDATE ─────────────────────────────────────────────
  async function fetchCandidateById(id) {
    const res = await fetch(`${FEC_BASE}/candidate/${encodeURIComponent(id)}/?api_key=${FEC_API_KEY}`);
    if (!res.ok) throw new Error(`FEC candidate ${res.status}`);
    const data = await res.json();
    const c = data?.results?.[0];
    return c ? normalizeCandidate(c) : null;
  }

  async function searchCandidate(query) {
    const url = `${FEC_BASE}/candidates/?q=${encodeURIComponent(query)}&api_key=${FEC_API_KEY}&per_page=20&sort=-receipts`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`FEC search ${res.status}`);
    const results = (await res.json())?.results;
    if (!results || results.length === 0) return null;

    // No token match means the search matched something unrelated. Say so
    // rather than showing the wrong person's money.
    const best = L.pickCandidate(results, query);
    return best ? normalizeCandidate(best) : null;
  }

  async function enrichFromCongressGov(member, query) {
    if (!CONGRESS_GOV_KEY || CONGRESS_GOV_KEY.startsWith('PASTE_')) return member;
    try {
      const url = `${CONGRESS_BASE}/member?query=${encodeURIComponent(query)}&currentMember=true&api_key=${CONGRESS_GOV_KEY}&format=json&limit=5`;
      const res = await fetch(url);
      if (!res.ok) return member;
      const members = (await res.json())?.members;
      if (!members?.length) return member;
      const q = FF.normalizeName(query);
      const m = members.find((x) => FF.normalizeName(x.name).includes(q));
      if (!m) return member; // no confident match: keep FEC's state and party
      return Object.assign({}, member, {
        state: m.state || member.state,
        party: m.partyName === 'Republican' ? 'R' : m.partyName === 'Democratic' || m.partyName === 'Democrat' ? 'D' : member.party,
      });
    } catch (e) {
      FF.log('Congress.gov enrichment failed', e);
      return member;
    }
  }

  // ── STEP 2: MONEY ──────────────────────────────────────────────────────────
  async function getFECTotals(member) {
    // No sort parameter: FEC rejects some sort fields with a 422.
    // Pull every cycle on file and pick the newest one here instead.
    const base = `${FEC_BASE}/candidates/totals/?candidate_id=${encodeURIComponent(member.fec_candidate_id)}&api_key=${FEC_API_KEY}&per_page=50`;
    let res = await fetch(base);
    if (res.status === 422) res = await fetch(`${base}&election_full=false`);
    if (!res.ok) {
      let detail = '';
      try { detail = JSON.stringify((await res.json())?.message || '').slice(0, 120); } catch (_) {}
      throw new Error(`FEC totals ${res.status} ${detail}`.trim());
    }
    const results = (await res.json())?.results || [];
    const r = results
      .filter((x) => (x.receipts ?? x.total_receipts ?? 0) > 0)
      .sort((a, b) => (b.cycle || b.election_year || 0) - (a.cycle || a.election_year || 0))[0] || results[0];
    if (!r) throw new Error('No FEC totals on file');
    return {
      source: 'fec.gov',
      cycle: r.cycle,
      coverageEnd: r.coverage_end_date || null,
      totalRaised: r.receipts ?? r.total_receipts ?? 0,
      donors: [],
      sectors: [],
      breakdown: [
        r.individual_itemized_contributions && ['Individuals (itemized)', r.individual_itemized_contributions],
        r.other_political_committee_contributions && ['PACs and committees', r.other_political_committee_contributions],
        r.candidate_contribution && ['Self-funded', r.candidate_contribution],
      ].filter(Boolean),
    };
  }

  // ── STEP 3: PACs (US-10) ─────────────────────────────────────────────────────
  // Find the candidate's principal campaign committee, then list the PACs and
  // committees that gave to it this two-year period, from itemized FEC receipts.
  async function getPacs(member) {
    const period = L.twoYearPeriod();
    const cRes = await fetch(`${FEC_BASE}/candidate/${encodeURIComponent(member.fec_candidate_id)}/committees/?designation=P&per_page=20&api_key=${FEC_API_KEY}`);
    if (!cRes.ok) throw new Error(`FEC committees ${cRes.status}`);
    const committees = (await cRes.json())?.results || [];
    const committee = committees.find((c) => (c.cycles || []).includes(period)) || committees[0];
    if (!committee) return { period, committeeId: null, pacs: [] };

    const base = `${FEC_BASE}/schedules/schedule_a/?committee_id=${encodeURIComponent(committee.committee_id)}&two_year_transaction_period=${period}&per_page=100&api_key=${FEC_API_KEY}`;
    let res = await fetch(`${base}&contributor_type=committee&sort=-contribution_receipt_amount`);
    if (res.status === 422) res = await fetch(`${base}&is_individual=false`);
    if (!res.ok) throw new Error(`FEC receipts ${res.status}`);
    const rows = (await res.json())?.results || [];
    return { period, committeeId: committee.committee_id, pacs: L.aggregatePacs(rows, 8) };
  }

  async function getFinance(member) {
    const finance = await getFECTotals(member);
    // PACs are extra: if this lookup fails, the totals still show.
    try {
      finance.pacInfo = await getPacs(member);
    } catch (e) {
      FF.log('PAC lookup failed', e);
      finance.pacInfo = null;
    }
    return finance;
  }

  // ── MODULE ─────────────────────────────────────────────────────────────────
  FF.modules.register({
    id: 'fec',
    label: 'Money',
    order: 10,

    async load(person) {
      let member = person.fecCandidateId
        ? await fetchCandidateById(person.fecCandidateId)
        : await searchCandidate(person.query);
      if (!member) return null;
      member = await enrichFromCongressGov(member, person.query);
      const finance = await getFinance(member);
      return { member, finance };
    },

    describe({ member }) {
      const office = OFFICE[member.office] || 'Federal office';
      const role = member.incumbent ? `Incumbent, ${office}` : `Candidate, ${office}`;
      const party = member.party === 'REP' || member.party === 'R' ? 'Republican'
        : member.party === 'DEM' || member.party === 'D' ? 'Democrat'
        : member.party;
      const where = member.state && member.state !== 'US' && member.state !== 'n/a' ? `, ${member.state}` : '';
      return { name: member.name, meta: `${role}${where}. ${party}.` };
    },

    source({ finance }) {
      return `src: ${finance.source}`;
    },

    render({ member, finance }) {
      const cycle = finance.cycle ? `Cycle ending ${finance.cycle}` : 'Latest cycle';
      const through = finance.coverageEnd ? String(finance.coverageEnd).slice(0, 10) : '';
      const stale = L.isStale(finance.cycle, through);
      const asOf = through ? `<div class="ff-asof">FEC filings through ${esc(FF.fmtDate(through))}</div>` : '';
      const warn = stale ? `
        <div class="ff-warn" role="note">FEC's summary for this cycle stops at ${esc(FF.fmtDate(through))}, so these totals are likely incomplete. Check the filings on FEC.gov.</div>` : '';

      const donors = finance.donors.length ? `
        <div class="ff-block">
          <div class="ff-block-label">Top contributors, ${esc(cycle)}</div>
          ${finance.donors.map((d) => `
            <div class="ff-row">
              <div class="ff-row-name">${esc(d.name)}</div>
              <div class="ff-row-val">${esc(fmt(d.total))}</div>
            </div>`).join('')}
        </div>` : '';

      const breakdown = finance.breakdown.length ? `
        <div class="ff-block">
          <div class="ff-block-label">Where it came from</div>
          ${finance.breakdown.map(([label, val]) => `
            <div class="ff-row">
              <div class="ff-row-name">${esc(label)}</div>
              <div class="ff-row-val">${esc(fmt(val))}</div>
            </div>`).join('')}
        </div>` : '';

      const sectors = finance.sectors.length ? `
        <div class="ff-block">
          <div class="ff-block-label">Donations by sector</div>
          ${finance.sectors.map((s) => `
            <div class="ff-bar-label"><span>${esc(s.name)}</span><span>${esc(fmt(s.total))}</span></div>
            <div class="ff-bar-track"><div class="ff-bar-fill" style="width:${Number(s.pct) || 0}%"></div></div>`).join('')}
        </div>` : '';

      // US-10: PACs and committees that gave this two-year period
      const p = finance.pacInfo;
      const years = p ? `${p.period - 1}–${p.period}` : '';
      const pacs = !p ? '' : p.pacs.length ? `
        <div class="ff-block">
          <div class="ff-block-label">PAC and committee money, ${esc(years)}</div>
          ${p.pacs.map((x) => `
            <div class="ff-row">
              <div class="ff-row-name">${esc(x.name)}</div>
              <div class="ff-row-val">${esc(fmt(x.total))}</div>
            </div>`).join('')}
          <div class="ff-asof">Largest itemized gifts to the main campaign committee in ${esc(years)} only. The PAC total above covers the whole election cycle.</div>
        </div>` : `
        <div class="ff-block">
          <div class="ff-block-label">PAC and committee money, ${esc(years)}</div>
          <div class="ff-asof">No PAC or committee contributions itemized to the main campaign committee this period.</div>
        </div>`;

      // US-25: every figure links back to its public source
      const fecId = member && member.fec_candidate_id;
      const fecUrl = fecId ? FF.safeUrl(`https://www.fec.gov/data/candidate/${encodeURIComponent(fecId)}/`) : '';
      const sourceLink = fecUrl ? `
        <div class="ff-block ff-src">
          <a class="ff-src-link" href="${esc(fecUrl)}" target="_blank" rel="noopener noreferrer">View these filings on FEC.gov</a>
        </div>` : '';

      return `
        <div class="ff-block">
          <div class="ff-block-label">Total raised</div>
          <div class="ff-total">
            <span class="ff-total-label">${esc(cycle)}</span>
            <span class="ff-total-val">${esc(fmt(finance.totalRaised))}</span>
          </div>
          ${asOf}${warn}
        </div>
        ${breakdown}${pacs}${donors}${sectors}${sourceLink}`;
    },
  });
})();
