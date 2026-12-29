// Preview builds only. Never part of a release.
// Flips the top of the home page between its three looks: add ?hero=a, ?hero=b or ?hero=c to the address.
(function () {
  'use strict';
  var m = /[?&]hero=([abc])\b/.exec(location.search), hero = document.querySelector('.hero[data-hero]');
  if (!m || !hero) return;
  hero.setAttribute('data-hero', m[1]);
  document.body.className = document.body.className.replace(/\bhero-[abc]\b/, 'hero-' + m[1]);
})();
