// Preview builds only. Never part of a release.
// 1. The Photos / No photos switch on the menu page (it remembers the last choice on that phone or computer).
// 2. Flips the top of the home page between its three looks: add ?hero=a, ?hero=b or ?hero=c to the address.
(function () {
  'use strict';
  var box = document.querySelector('.preview-switch');
  function pics(on) {
    document.body.classList.toggle('pics-off', !on);
    var b = box.querySelectorAll('button');
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String((b[i].getAttribute('data-pics') === 'on') === on));
    try { localStorage.setItem('preview-pics', on ? 'on' : 'off'); } catch (e) { /* private window: just don't remember */ }
  }
  if (box) {
    var was = null;
    try { was = localStorage.getItem('preview-pics'); } catch (e) { /* as above */ }
    if (was === 'off') pics(false);
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (b) pics(b.getAttribute('data-pics') === 'on');
    });
  }

  var m = /[?&]hero=([abc])\b/.exec(location.search), hero = document.querySelector('.hero[data-hero]');
  if (!m || !hero) return;
  hero.setAttribute('data-hero', m[1]);
  document.body.className = document.body.className.replace(/\bhero-[abc]\b/, 'hero-' + m[1]);
})();
