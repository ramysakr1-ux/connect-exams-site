/* THE WAY BACK TO THE WEBSITE (Ramy, 20 Dec 2026: "add the Back strip to Lite and Exams").
   The company's website, connectelt.com, opens Connect Exams in the same tab. A visitor who came from
   there gets one strip above the page with the website's own Back button: a word in a square. It is
   remembered for the tab, so it stays on the home page, the test finder and the results page, and goes
   when the tab closes. Nobody else sees it: a student who typed the address has no such referrer.
   Not on a test itself, where nothing should sit above the clock. */
(function () {
  var WEBSITE = 'https://www.connectelt.com', KEY = 'from-connect-website';
  function isWebsite(host) { return host === 'connectelt.com' || host === 'www.connectelt.com'; }
  var came = false;
  try {
    if (document.referrer && isWebsite(new URL(document.referrer).hostname)) { came = true; sessionStorage.setItem(KEY, '1'); }
    else came = sessionStorage.getItem(KEY) === '1';
  } catch (e) { /* a browser that refuses the tab's memory shows no strip */ }
  if (!came) return;
  function draw() {
    if (document.querySelector('.cx-from-website')) return;
    var css = document.createElement('style');
    css.textContent =
      '.cx-from-website{display:flex;align-items:center;gap:12px;padding:8px 16px;background:#f6f3ec;border-bottom:1px solid #d9d3c6;font:400 14px/1.3 "DM Sans",system-ui,sans-serif;color:#5a6470}' +
      '.cx-from-website a{flex:none;padding:7px 18px;border:1px solid rgba(27,37,48,.5);border-radius:10px;font-weight:600;color:#1b2530;text-decoration:none;background:transparent}' +
      '.cx-from-website a:hover{background:rgba(27,37,48,.07)}' +
      '.cx-from-website a:focus-visible{outline:2px solid #1b2530;outline-offset:2px}' +
      'html[data-theme="dark"] .cx-from-website{background:#131c26;border-bottom-color:#33404e;color:#b9c4cf}' +
      'html[data-theme="dark"] .cx-from-website a{color:#f3efe6;border-color:rgba(243,239,230,.5)}' +
      'html[data-theme="dark"] .cx-from-website a:hover{background:rgba(243,239,230,.08)}' +
      'html[data-theme="dark"] .cx-from-website a:focus-visible{outline-color:#f3efe6}' +
      '@media print{.cx-from-website{display:none}}';
    document.head.appendChild(css);
    var strip = document.createElement('div');
    strip.className = 'cx-from-website';
    strip.innerHTML = '<a href="' + WEBSITE + '">Back</a><span>to the Connect website</span>';
    document.body.insertBefore(strip, document.body.firstChild);
  }
  if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw);
})();
