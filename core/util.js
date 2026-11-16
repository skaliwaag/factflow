// FactFlow core/util.js
// Loaded first. Everything FactFlow defines hangs off window.FF, which lives in
// the extension's isolated world, so host pages cannot see or tamper with it.

(function () {
  const FF = (window.FF = window.FF || {});

  FF.DEBUG = false;
  FF.log = (...args) => { if (FF.DEBUG) console.log('[FactFlow]', ...args); };

  // Escape anything that gets interpolated into innerHTML. API responses and
  // user input both pass through here, since the panel lives inside
  // arbitrary host pages.
  FF.esc = function (value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // Only allow http(s) links into the panel.
  FF.safeUrl = function (url) {
    try {
      const u = new URL(url);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
    } catch (_) {
      return null;
    }
  };

  // Wayback Machine lookup for any URL: lists every capture, so a deleted or
  // edited page still has a record.
  FF.archiveUrl = function (url) {
    const safe = FF.safeUrl(url);
    return safe ? `https://web.archive.org/web/*/${safe}` : null;
  };

  FF.fmtMoney = function (n) {
    if (n === null || n === undefined || n === '') return 'n/a';
    const num = typeof n === 'string' ? parseFloat(n.replace(/[^0-9.-]/g, '')) : Number(n);
    if (Number.isNaN(num)) return 'n/a';
    if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
    if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
    return `$${Math.round(num)}`;
  };

  const MONTHS = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July',
    'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

  // Accepts 'YYYY', 'YYYY-MM', or 'YYYY-MM-DD' so records can be honest about
  // how precise a date actually is.
  FF.fmtDate = function (iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    if (!m) return String(y);
    if (!d) return `${MONTHS[m - 1]} ${y}`;
    return `${MONTHS[m - 1]} ${d}, ${y}`;
  };

  // "Donald J. Trump" -> "donald j trump"
  FF.normalizeName = function (s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };
})();
