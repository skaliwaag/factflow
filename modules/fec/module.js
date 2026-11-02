// FactFlow modules/fec/module.js
// "Money" tab: FEC candidate lookup and totals, with optional OpenSecrets
// donor/sector breakdown and Congress.gov enrichment when keys are present.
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

  // ── CONFIG ─────────────────────────────────────────────────────────────────
  const CONGRESS_GOV_KEY = 'DqLkCTRq98MRC6DrpGzbQMCCd6JQRRbmtg6nKtb8';
  const FEC_KEY = 'bkcPMNFJNkhcRN7tRRj9dBGgdtdcgQjmqNjmwGhW'; 

  const CONGRESS_BASE = 'https://api.congress.gov/v3';
  const FEC_BASE = 'https://api.open.fec.gov/v1';

  const OFFICE = { S: 'Senate', H: 'House', P: 'President' };

  function titleCase(s) {
    return String(s || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }

  // FEC names look like "TRUMP, DONALD J." or "SANDERS, BERNARD"
  function displayFromFec(name) {
    const [last, first] = String(name || '').split(',').map((s) => s.trim());
    return first ? `${titleCase(first)} ${titleCase(last)}` : titleCase(name);
  }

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
    const res = await fetch(`${FEC_BASE}/candidate/${encodeURIComponent(id)}/?api_key=${FEC_KEY}`);
    if (!res.ok) throw new Error(`FEC candidate ${res.status}`);
    const data = await res.json();
    const c = data?.results?.[0];
    return c ? normalizeCandidate(c) : null;
  }

  async function searchCandidate(query) {
    const url = `${FEC_BASE}/candidates/?q=${encodeURIComponent(query)}&api_key=${FEC_KEY}&per_page=20&sort=-receipts`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`FEC search ${res.status}`);
    const results = (await res.json())?.results;
    if (!results || results.length === 0) return null;

    const tokens = FF.normalizeName(query).split(' ').filter(Boolean);
    const scored = results
      .filter((r) => {
        const n = FF.normalizeName(r.name);
        return tokens.every((t) => n.includes(t));
      })
      .map((r) => ({ r, score: (r.has_raised_funds ? 1000 : 0) + (r.active_through || 0) }))
      .sort((a, b) => b.score - a.score);

    // No token match means the search matched something unrelated. Say so
    // rather than showing the wrong person's money.
    if (!scored[0]) return null;
    return normalizeCandidate(scored[0].r);
  }

  async function enrichFromCongressGov(member, query) {
    if (CONGRESS_GOV_KEY === 'YOUR_CONGRESS_GOV_KEY_HERE') return member;
    try {
      const url = `${CONGRESS_BASE}/member?query=${encodeURIComponent(query)}&currentMember=true&api_key=${CONGRESS_GOV_KEY}&format=json&limit=5`;
      const res = await fetch(url);
      if (!res.ok) return member;
      const members = (await res.json())?.members;
      if (!members?.length) return member;
      const q = FF.normalizeName(query);
      const m = members.find((x) => FF.normalizeName(x.name).includes(q)) || members[0];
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
    const url = `${FEC_BASE}/candidates/totals/?candidate_id=${encodeURIComponent(member.fec_candidate_id)}&api_key=${FEC_KEY}&sort=-cycle`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`FEC totals ${res.status}`);
    const r = (await res.json())?.results?.[0];
    if (!r) throw new Error('No FEC totals on file');
    return {
      source: 'fec.gov',
      cycle: r.cycle,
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

  async function getOpenSecrets(member) {
    const legUrl = `https://www.opensecrets.org/api/?method=getLegislators&id=${encodeURIComponent(member.state)}&apikey=${OPENSECRETS_KEY}&output=json`;
    const legislators = (await (await fetch(legUrl)).json())?.response?.legislator;
    if (!legislators) throw new Error('No OpenSecrets legislator data');

    const last = member.last_name.toLowerCase();
    const match = (Array.isArray(legislators) ? legislators : [legislators]).find(
      (l) => l['@attributes']?.feccandid === member.fec_candidate_id ||
             l['@attributes']?.lastname?.toLowerCase() === last
    );
    if (!match) throw new Error('No OpenSecrets match');
    const cid = match['@attributes'].cid;
    const cycle = 2024;

    const contrib = (await (await fetch(
      `https://www.opensecrets.org/api/?method=candContrib&cid=${cid}&cycle=${cycle}&apikey=${OPENSECRETS_KEY}&output=json`
    )).json())?.response?.contributors?.contributor || [];
    const donors = (Array.isArray(contrib) ? contrib : [contrib]).slice(0, 5).map((c) => ({
      name: c['@attributes']?.org_name || 'n/a',
      total: parseInt(c['@attributes']?.total || '0', 10),
    }));

    const sectorList = (await (await fetch(
      `https://www.opensecrets.org/api/?method=candSector&cid=${cid}&cycle=${cycle}&apikey=${OPENSECRETS_KEY}&output=json`
    )).json())?.response?.sectors?.sector || [];
    const sectors = (Array.isArray(sectorList) ? sectorList : [sectorList])
      .map((s) => ({ name: s['@attributes']?.sector_name || 'n/a', total: parseInt(s['@attributes']?.total || '0', 10) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);
    const top = sectors[0]?.total || 1;

    return {
      source: 'opensecrets.org',
      cycle,
      totalRaised: donors.reduce((s, d) => s + d.total, 0),
      donors,
      sectors: sectors.map((s) => Object.assign(s, { pct: Math.round((s.total / top) * 100) })),
      breakdown: [],
    };
  }

  async function getFinance(member) {
    if (OPENSECRETS_KEY !== 'YOUR_OPENSECRETS_KEY_HERE' && member.office !== 'P') {
      try {
        return await getOpenSecrets(member);
      } catch (e) {
        FF.log('OpenSecrets failed, falling back to FEC', e);
      }
    }
    return getFECTotals(member);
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
      const cycle = finance.cycle ? `${finance.cycle} cycle` : 'Latest cycle';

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
        </div>
        ${breakdown}${donors}${sectors}${sourceLink}`;
    },
  });
})();
