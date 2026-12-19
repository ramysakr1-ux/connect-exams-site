/* LIGHT OR DARK (Ramy, 19 Dec 2026): the same three icons as Connect English and Lite. Loaded in the head, so a dark page
   is dark from its first paint. This device is the default; the choice stays in this browser. Colors: dark.css. */
(function () {
  var KEY = 'cx-theme', root = document.documentElement, memory = null;
  var me = document.currentScript; if (me && me.dataset.page) root.setAttribute('data-page', me.dataset.page);
  var CHOICES = [
    ['device', 'Same as this device', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'],
    ['light', 'Light', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
    ['dark', 'Dark', '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>']
  ];
  var device = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function saved() {
    if (memory) return memory;
    try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'device'; } catch (e) { return 'device'; }
  }
  function isDark(choice) { return choice === 'dark' || (choice === 'device' && !!device && device.matches); }
  function apply(choice) {
    var dark = isDark(choice);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) { if (!bar.dataset.day) bar.dataset.day = bar.content; bar.content = dark ? '#0f161e' : bar.dataset.day; }
    document.querySelectorAll('.cx-theme [data-choice]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.choice === choice)); });
    try { document.dispatchEvent(new CustomEvent('cx-theme', { detail: { dark: dark } })); } catch (e) {}
  }
  window.cxThemeDark = function () { return isDark(saved()); };
  function draw() {
    var place = document.querySelector('.bar .in') || document.querySelector('header .actions') || document.querySelector('header');
    if (!place || document.querySelector('.cx-theme')) return;
    var g = document.createElement('div');
    g.className = 'cx-theme'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Light or dark');
    g.innerHTML = CHOICES.map(function (c) {
      return '<button type="button" data-choice="' + c[0] + '" aria-label="' + c[1] + '" title="' + c[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + c[2] + '</svg></button>';
    }).join('');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('[data-choice]'); if (!b) return;
      var next = b.dataset.choice;
      try { if (next === 'device') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); memory = null; } catch (x) { memory = next; }
      apply(next);
    });
    place.appendChild(g); apply(saved());
  }
  apply(saved());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw();
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(saved()); });
  if (device) { var follow = function () { apply(saved()); }; if (device.addEventListener) device.addEventListener('change', follow); else if (device.addListener) device.addListener(follow); }
})();
