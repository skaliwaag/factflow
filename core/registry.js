// FactFlow core/registry.js
// Two small registries:
//   FF.modules   data sources that each contribute one tab to the panel
//   FF.identity  known people and their aliases, contributed by datasets,
//                so a name can be resolved locally before any network call
//
// Module contract:
//   {
//     id:      'fec',                        unique string
//     label:   'Money',                      tab label shown to users
//     order:   10,                           tab order, lower comes first
//     load:    async (person) => data|null,  null means "nothing for this person"
//     render:  (data, person) => html,       MUST escape interpolated values
//     describe:(data) => ({ name, meta }),   optional, fills the panel header
//     source:  (data) => 'src: ...'          optional footer text
//   }
// A module that throws shows an error inside its own tab; it never blocks the
// other modules.

(function () {
  const FF = window.FF;

  // ── MODULES ────────────────────────────────────────────────────────────────
  const modules = [];

  FF.modules = {
    register(mod) {
      for (const key of ['id', 'label', 'load', 'render']) {
        if (!mod || !mod[key]) throw new Error(`FactFlow module is missing "${key}"`);
      }
      if (modules.some((m) => m.id === mod.id)) {
        throw new Error(`FactFlow module "${mod.id}" registered twice`);
      }
      modules.push(mod);
      modules.sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
    },
    list() {
      return modules.slice();
    },
  };

  // ── IDENTITY ───────────────────────────────────────────────────────────────
  const byId = new Map();       // id -> merged identity fields
  const aliasToId = new Map();  // normalized alias -> id

  FF.identity = {
    // person: { id, name, aliases?, shortAliases?, fecCandidateId? }
    // shortAliases (like a bare surname) resolve typed input only. A future
    // auto-highlight feature must match full names, never short aliases.
    register(person) {
      if (!person?.id || !person?.name) return;
      const merged = Object.assign({}, byId.get(person.id), {
        id: person.id,
        name: person.name,
        fecCandidateId: person.fecCandidateId ?? byId.get(person.id)?.fecCandidateId,
      });
      byId.set(person.id, merged);

      const names = [person.name, ...(person.aliases || []), ...(person.shortAliases || [])];
      for (const n of names) {
        const key = FF.normalizeName(n);
        const existing = aliasToId.get(key);
        if (existing && existing !== person.id) {
          console.warn(`[FactFlow] alias "${n}" already belongs to ${existing}; skipped for ${person.id}`);
          continue;
        }
        aliasToId.set(key, person.id);
      }
    },

    // Always returns a person object. Unknown names come back with id: null
    // and are passed to modules as a plain search query.
    resolve(input) {
      const query = String(input || '').trim();
      const id = aliasToId.get(FF.normalizeName(query));
      if (id) return Object.assign({}, byId.get(id), { query, known: true });
      return { id: null, name: query, query, known: false };
    },
  };
})();
