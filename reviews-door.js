/* RAMY'S DOOR TO THE REVIEWS (24 Dec 2026: "a shortcut through Connect Exams, just for me, only me can see").
   The home page is the same file for everyone, so it cannot know who is looking. This browser remembers instead:
   opening the home page once with ?reviews=on shows a Reviews button in the header from then on, and ?reviews=off
   takes it away. The button is only a door. What keeps the reviews private is the page behind it, which asks for a
   Connect sign-in with examiner access; nothing about a student is on this site or in this file. */
(function () {
  var KEY = 'cx-reviews-door', on = false;
  try {
    var url = new URL(location.href), ask = url.searchParams.get('reviews');
    if (ask === 'on') localStorage.setItem(KEY, '1');
    if (ask === 'off') localStorage.removeItem(KEY);
    if (ask === 'on' || ask === 'off') { url.searchParams.delete('reviews'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
    on = localStorage.getItem(KEY) === '1';
  } catch (e) { /* a browser that refuses to remember shows no button */ }
  if (!on) return;
  var actions = document.querySelector('header.top .actions');
  if (!actions || actions.querySelector('.cx-reviews')) return;
  var css = document.createElement('style');
  css.textContent =
    'header.top .actions{display:flex;align-items:center;gap:10px}' +
    'header.top .cx-reviews{display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;padding:8px 18px;border:1px solid rgba(27,37,48,.5);border-radius:10px;font-weight:600;color:#1b2530;text-decoration:none}' +
    'header.top .cx-reviews:hover{background:rgba(27,37,48,.07)}' +
    'html[data-theme="dark"] header.top .cx-reviews{color:#f3efe6;border-color:rgba(243,239,230,.5)}' +
    'html[data-theme="dark"] header.top .cx-reviews:hover{background:rgba(243,239,230,.08)}';
  document.head.appendChild(css);
  var a = document.createElement('a');
  a.className = 'cx-reviews';
  a.href = '/reviews.html';   // inside this address, so the installed app shows no bar (26 Dec 2026)
  a.textContent = 'Reviews';
  actions.insertBefore(a, actions.firstChild);
})();
