// FactFlow modules/legal-record/module.js
// "Legal record" tab: court outcomes grouped by legal status, each with a
// dated timeline, the subject's stated position, sources, and an archive link.

(function () {
  const FF = window.FF;
  const esc = FF.esc;
  const DATA = FF.data.legalRecord;

  const peopleById = new Map(DATA.people.map((p) => [p.id, p]));
  DATA.people.forEach((p) => FF.identity.register(p));

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // One plain sentence a reader can take away without opening anything.
  function summarize(records) {
    const count = (cat) => records.filter((r) => r.category === cat).length;
    const parts = [];
    const crim = count('criminal-conviction');
    const civil = count('civil-liability');
    const contempt = count('contempt');
    const admit = count('admission');
    if (crim) parts.push(plural(crim, 'criminal conviction', 'criminal convictions'));
    if (civil) parts.push(plural(civil, 'civil liability finding', 'civil liability findings'));
    if (contempt) parts.push(plural(contempt, 'contempt finding', 'contempt findings'));
    if (admit) parts.push(plural(admit, 'admission in a court agreement', 'admissions in court agreements'));

    let text = parts.length
      ? `${parts.slice(0, -1).join(', ')}${parts.length > 1 ? ', and ' : ''}${parts[parts.length - 1]}.`
      : 'No adverse court findings on record.';
    const appeals = records.filter((r) => r.status === 'on-appeal').length;
    if (appeals) text += ` ${plural(appeals, 'item is', 'items are')} still on appeal.`;
    return text;
  }

  function renderSources(sources) {
    return sources.map((s) => {
      const url = FF.safeUrl(s.url);
      if (!url) return '';
      const archive = FF.archiveUrl(url);
      return `
        <li>
          <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>
          <a class="ff-lr-archive" href="${esc(archive)}" target="_blank" rel="noopener noreferrer"
             aria-label="Archived copies of ${esc(s.label)}">archived copies</a>
        </li>`;
    }).join('');
  }

  function renderRecord(r) {
    const statusLabel = DATA.statuses[r.status] || r.status;
    const timeline = r.history.map(([date, event]) => `
      <li><time datetime="${esc(date)}">${esc(FF.fmtDate(date))}</time><span>${esc(event)}</span></li>`).join('');

    return `
      <details class="ff-lr-item">
        <summary>
          <span class="ff-lr-title">${esc(r.title)}</span>
          <span class="ff-lr-status ff-lr-status--${esc(r.status)}">${esc(statusLabel)}</span>
        </summary>
        <div class="ff-lr-detail">
          <p class="ff-lr-case">${esc(r.caseName)}<br>${esc(r.court)}</p>
          <p>${esc(r.summary)}</p>
          <p><strong>Outcome.</strong> ${esc(r.outcome)}</p>
          ${r.statusNote ? `<p><strong>Where it stands.</strong> ${esc(r.statusNote)}</p>` : ''}
          <p class="ff-lr-response"><strong>His position.</strong> ${esc(r.response)}</p>
          <ol class="ff-lr-timeline" aria-label="Timeline">${timeline}</ol>
          <ul class="ff-lr-sources" aria-label="Sources">${renderSources(r.sources)}</ul>
          ${r.needsReview ? `<p class="ff-lr-review">Needs review: ${esc(r.needsReview)}</p>` : ''}
          <p class="ff-lr-verified">Last verified ${esc(FF.fmtDate(r.verified))}</p>
        </div>
      </details>`;
  }

  FF.modules.register({
    id: 'legal-record',
    label: 'Legal record',
    order: 20,

    async load(person) {
      return (person.id && peopleById.get(person.id)) || null;
    },

    describe(p) {
      return { name: p.name, meta: 'Court outcomes on record.' };
    },

    source() {
      return `src: court records and reporting, v${DATA.datasetVersion}`;
    },

    render(p) {
      const sections = DATA.categories.map((cat) => {
        const recs = p.records.filter((r) => r.category === cat.id);
        if (!recs.length) return '';
        return `
          <section class="ff-lr-cat" aria-labelledby="ff-lr-${esc(cat.id)}">
            <h3 id="ff-lr-${esc(cat.id)}">${esc(cat.label)} <span class="ff-lr-count">(${recs.length})</span></h3>
            <p class="ff-lr-def">${esc(cat.plain)}</p>
            ${recs.map(renderRecord).join('')}
          </section>`;
      }).join('');

      const corrections = FF.safeUrl(DATA.correctionsUrl);
      return `
        <p class="ff-lr-summary">${esc(summarize(p.records))}</p>
        <p class="ff-lr-scope">Court outcomes only, grouped by legal status. Allegations and lawsuits over government policy are not listed. Open any item for sources and a timeline.</p>
        ${sections}
        ${corrections ? `<p class="ff-lr-scope"><a href="${esc(corrections)}" target="_blank" rel="noopener noreferrer">Report a correction</a></p>` : ''}`;
    },
  });
})();
