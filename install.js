/* THE INSTALL PILL (Ramy, 14 Dec 2026: "please add the install button to the exam site"). Lite's install coin
   (connect-Hub hub-shared.js, hubInstallHint), same rules and words: never when already installed; Chrome and Edge
   hand us a real install (beforeinstallprompt) and the pill opens it; iPhone and iPad get Share, then Add to Home
   Screen; Safari on a Mac gets File, then Add to Dock. A browser with nothing to press (Firefox, Chrome that will
   not install here, an app already installed) shows no pill at all. No service worker: Chrome no longer needs one
   to install, and this site keeps nothing offline. */
(function(){
  var host = document.getElementById('cx-install');
  if (!host) return;
  try {
    if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
    if (localStorage.getItem('cx-installed') === '1') return;
  } catch (e) { return; }
  var ua = navigator.userAgent;
  var ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var macSafari = !ios && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
  var deferred = null, already = false, open = false;
  var MARK = '<svg viewBox="8 28 104 64" width="16" height="10" fill="none" aria-hidden="true"><path d="M56.1 42.2 A 24 24 0 1 0 56.1 77.8" stroke="#c79a4b" stroke-width="13" stroke-linecap="round"></path><path d="M96.1 42.2 A 24 24 0 1 0 96.1 77.8" stroke="currentColor" stroke-width="13" stroke-linecap="round"></path></svg>';
  var draw = function(){
    if (already || !(ios || macSafari || deferred)) { host.hidden = true; return; }
    host.hidden = false;
    var how = deferred ? '' : ios ? 'Tap <b>Share</b>, then <b>Add to Home Screen</b>.'
            : 'In Safari, choose <b>File</b>, then <b>Add to Dock</b>.';
    host.innerHTML = '<button type="button" class="install-chip" aria-expanded="' + (open && how ? 'true' : 'false') + '">' + MARK + 'Put Connect exams on your ' + (ios ? 'phone' : 'phone or computer') + '</button>'
      + (open && how ? '<span class="install-how" role="note">' + how + '</span>' : '');
    host.querySelector('.install-chip').addEventListener('click', function(){
      if (deferred) { deferred.prompt(); deferred.userChoice.then(function(r){ if (r && r.outcome === 'accepted') installed(); }); return; }
      open = !open; draw();
    });
  };
  var installed = function(){ try { localStorage.setItem('cx-installed', '1'); } catch (e) {} host.hidden = true; };
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; draw(); });
  window.addEventListener('appinstalled', installed);
  document.addEventListener('click', function(e){ if (open && e.target.isConnected && !host.contains(e.target)) { open = false; draw(); } });
  try {
    if (navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(function(apps){ if (apps && apps.length) { already = true; draw(); } }, function(){});
  } catch (e) {}
  draw();
})();
