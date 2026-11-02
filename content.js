// FactFlow content.js
// Panel shell. Resolves a name, asks every registered module for data in
// parallel, and gives each module that has something its own tab.
// Data logic lives in modules/; this file only handles layout and events.

(function () {
  const FF = window.FF;
  const esc = FF.esc;

  const QUICK_PICKS = [
    { display: 'Donald Trump',    query: 'Donald Trump'  },
    { display: 'Mitch McConnell', query: 'McConnell'     },
    { display: 'Ted Cruz',        query: 'Cruz'          },
    { display: 'AOC',             query: 'Ocasio-Cortez' },
    { display: 'Bernie Sanders',  query: 'Sanders'       },
    { display: 'Josh Hawley',     query: 'Hawley'        },
  ];

  const cache = new Map();   // resolved key -> { person, header, sections }
  let current = null;        // the result currently on screen
  let activeTabId = null;    // remembered across lookups

  const $ = (id) => document.getElementById(id);

  // ── BUILD ──────────────────────────────────────────────────────────────────
  function buildOverlay() {
    if ($('factflow-root')) return;

    const chips = QUICK_PICKS.map((n) =>
      `<button class="ff-chip" type="button" data-query="${esc(n.query)}" data-display="${esc(n.display)}">${esc(n.display)}</button>`
    ).join('');

    const root = document.createElement('div');
    root.id = 'factflow-root';
    root.innerHTML = `
      <div class="ff-panel" role="complementary" aria-label="FactFlow">
        <div class="ff-header">
          <div class="ff-logo">Fact<span>Flow</span></div>
          <div class="ff-status" aria-live="polite">
            <div class="ff-dot idle" id="ff-dot"></div>
            <span id="ff-status-text">ready</span>
          </div>
        </div>

        <div class="ff-search">
          <label class="ff-sr" for="ff-input">Name to look up</label>
          <input class="ff-input" id="ff-input" type="text" placeholder="Enter a name..." autocomplete="off" />
          <button class="ff-btn" id="ff-lookup-btn" type="button">Look up</button>
        </div>

        <div class="ff-quickpicks">
          <div class="ff-quickpicks-label">Try a name</div>
          <div class="ff-chips">${chips}</div>
        </div>

        <div class="ff-person" id="ff-person" hidden></div>
        <div class="ff-tabs" id="ff-tabs" role="tablist" aria-label="Data sources" hidden></div>

        <div class="ff-body" id="ff-body" role="tabpanel" tabindex="0">
          <div class="ff-state">Enter a name or pick one above.</div>
        </div>

        <div class="ff-footer">
          <span class="ff-source" id="ff-source-label">src: fec.gov, court records</span>
          <button class="ff-close" id="ff-close-btn" type="button" title="Hide FactFlow" aria-label="Hide FactFlow">✕</button>
        </div>
      </div>`;
    document.body.appendChild(root);

    const toggle = document.createElement('button');
    toggle.id = 'factflow-toggle';
    toggle.type = 'button';
    toggle.textContent = 'FF';
    toggle.title = 'Open FactFlow';
    toggle.setAttribute('aria-label', 'Open FactFlow');
    document.body.appendChild(toggle);

    const submit = () => {
      const val = $('ff-input').value.trim();
      if (val) lookup(val);
    };
    $('ff-lookup-btn').addEventListener('click', submit);
    $('ff-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

    root.querySelectorAll('.ff-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $('ff-input').value = chip.dataset.display;
        lookup(chip.dataset.query);
      });
    });

    $('ff-close-btn').addEventListener('click', () => {
      root.style.display = 'none';
      toggle.style.display = 'block';
      toggle.focus();
    });
    toggle.addEventListener('click', () => {
      root.style.display = 'block';
      toggle.style.display = 'none';
      $('ff-input').focus();
    });
  }

  // ── STATE HELPERS ──────────────────────────────────────────────────────────
  function setStatus(state, text) {
    const dot = $('ff-dot');
    const span = $('ff-status-text');
    if (!dot || !span) return;
    dot.className = `ff-dot ${state}`;
    span.textContent = text;
  }

  function setBody(html) {
    const body = $('ff-body');
    if (body) body.innerHTML = html;
  }

  function hideResultChrome() {
    $('ff-person').hidden = true;
    $('ff-tabs').hidden = true;
  }

  // ── LOOKUP ─────────────────────────────────────────────────────────────────
  async function lookup(input) {
    const person = FF.identity.resolve(input);
    const key = person.id || FF.normalizeName(person.query);

    if (cache.has(key)) return show(cache.get(key));

    hideResultChrome();
    setStatus('loading', 'searching');
    setBody(`<div class="ff-state loading">Looking up ${esc(person.name)}...</div>`);

    const mods = FF.modules.list();
    const settled = await Promise.allSettled(mods.map((m) => m.load(person)));

    const sections = [];
    settled.forEach((r, i) => {
      const mod = mods[i];
      if (r.status === 'fulfilled' && r.value) sections.push({ mod, data: r.value });
      else if (r.status === 'rejected') {
        FF.log(`${mod.id} failed`, r.reason);
        sections.push({ mod, error: r.reason });
      }
    });

    const hasData = sections.some((s) => !s.error);
    if (!hasData) {
      const errors = sections.filter((s) => s.error);
      setStatus('error', errors.length ? 'error' : 'not found');
      setBody(errors.length
        ? `<div class="ff-state error">Lookup failed: ${esc(errors.map((e) => `${e.mod.label}: ${e.error?.message || 'unknown error'}`).join('; '))}</div>`
        : `<div class="ff-state error">No records found for "${esc(person.name)}". Check the spelling or try the full name.</div>`);
      return;
    }

    // Header comes from the first module that can describe the person.
    let header = { name: person.name, meta: '' };
    for (const s of sections) {
      if (!s.error && s.mod.describe) { header = s.mod.describe(s.data); break; }
    }

    const result = { person, header, sections };
    cache.set(key, result);
    show(result);
  }

  // ── RENDER ─────────────────────────────────────────────────────────────────
  function show(result) {
    current = result;
    setStatus('', 'live');

    const personEl = $('ff-person');
    personEl.innerHTML = `
      <div class="ff-speaker-name">${esc(result.header.name)}</div>
      ${result.header.meta ? `<div class="ff-speaker-meta">${esc(result.header.meta)}</div>` : ''}`;
    personEl.hidden = false;

    const ids = result.sections.map((s) => s.mod.id);
    if (!ids.includes(activeTabId)) activeTabId = ids[0];

    const tabs = $('ff-tabs');
    tabs.innerHTML = result.sections.map((s) => `
      <button type="button" role="tab" class="ff-tab" id="ff-tab-${esc(s.mod.id)}"
        data-id="${esc(s.mod.id)}" aria-controls="ff-body"
        aria-selected="${s.mod.id === activeTabId}" tabindex="${s.mod.id === activeTabId ? 0 : -1}">
        ${esc(s.mod.label)}
      </button>`).join('');
    tabs.hidden = result.sections.length < 2;

    tabs.querySelectorAll('.ff-tab').forEach((btn) => {
      btn.addEventListener('click', () => selectTab(btn.dataset.id, false));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const i = ids.indexOf(btn.dataset.id);
        const next = ids[(i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length];
        selectTab(next, true);
      });
    });

    renderActive();
  }

  function selectTab(id, moveFocus) {
    activeTabId = id;
    $('ff-tabs').querySelectorAll('.ff-tab').forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && moveFocus) b.focus();
    });
    renderActive();
  }

  function renderActive() {
    const s = current.sections.find((x) => x.mod.id === activeTabId);
    const body = $('ff-body');
    body.setAttribute('aria-labelledby', `ff-tab-${s.mod.id}`);
    body.scrollTop = 0;

    if (s.error) {
      setBody(`<div class="ff-state error">${esc(s.mod.label)} data is unavailable right now: ${esc(s.error?.message || 'unknown error')}</div>`);
      $('ff-source-label').textContent = '';
      return;
    }
    try {
      setBody(s.mod.render(s.data, current.person));
      $('ff-source-label').textContent = s.mod.source ? s.mod.source(s.data) : '';
    } catch (e) {
      console.error('[FactFlow]', e);
      setBody(`<div class="ff-state error">${esc(s.mod.label)} could not be displayed.</div>`);
    }
  }

  buildOverlay();
})();
