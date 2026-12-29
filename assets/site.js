// eighty five website, trial3_291226.
// 1. "Open now" line and today's row in the hours table, in Melbourne time, from the hours the build wrote on <body>.
// 2. Hides a dated notice (holiday hours) once its last day has passed.
// 3. On the menu page, shows which section you are in.
// The site works without this file: every page already shows the full hours and the whole menu.
(function () {
  'use strict';
  var H;
  try { H = JSON.parse(document.body.getAttribute('data-hours')); } catch (e) { H = null; }

  function clock(t) {
    var p = t.split(':'), h = parseInt(p[0], 10), m = parseInt(p[1], 10);
    return (h % 12 || 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + (h < 12 ? 'am' : 'pm');
  }
  function mins(t) { var p = t.split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Melbourne's date, weekday and minutes past midnight, whatever the visitor's own clock says.
  function melbourne(offsetDays) {
    var parts = new Intl.DateTimeFormat('en-AU', {
      timeZone: H.tz, weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    var g = {};
    for (var i = 0; i < parts.length; i++) g[parts[i].type] = parts[i].value;
    var d = new Date(Date.UTC(+g.year, +g.month - 1, +g.day + (offsetDays || 0)));
    var names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return {
      date: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()),
      day: names[d.getUTCDay()],
      now: (parseInt(g.hour, 10) % 24) * 60 + parseInt(g.minute, 10)
    };
  }
  function hoursFor(day) {
    for (var i = 0; i < H.special.length; i++) {
      var s = H.special[i];
      if (day.date >= s.from && day.date <= s.to) return [s.opens, s.closes];
    }
    return H.days[day.day] || null;
  }

  function hoursUi() {
    if (!H || !window.Intl) return;
    var today = melbourne(0), tomorrow = melbourne(1), h = hoursFor(today), next = hoursFor(tomorrow);

    var rows = document.querySelectorAll('tr[data-day="' + today.day + '"]');
    for (var i = 0; i < rows.length; i++) {
      rows[i].className = 'is-today';
      if (h) rows[i].cells[1].textContent = clock(h[0]) + ' to ' + clock(h[1]);
    }
    var dated = document.querySelectorAll('[data-until]');
    for (var j = 0; j < dated.length; j++) {
      if (today.date > dated[j].getAttribute('data-until')) dated[j].hidden = true;
    }

    var line = document.querySelector('[data-status]'), text = document.querySelector('[data-status-text]');
    if (!line || !text) return;
    if (h && today.now >= mins(h[0]) && today.now < mins(h[1])) {
      line.className += ' is-open';
      text.textContent = 'Open now · closes ' + clock(h[1]);
    } else if (h && today.now < mins(h[0])) {
      text.textContent = 'Closed · opens ' + clock(h[0]) + ' today';
    } else if (next) {
      text.textContent = 'Closed · opens ' + clock(next[0]) + ' tomorrow';
    }
  }

  function menuUi() {
    var nav = document.querySelector('.menu-nav');
    if (!nav || !('IntersectionObserver' in window)) return;
    var chips = nav.querySelectorAll('.chips a'), tabs = nav.querySelectorAll('.tabs a'), strip = nav.querySelector('[data-chips]');
    var byId = {}, current = null;
    for (var i = 0; i < chips.length; i++) byId[chips[i].getAttribute('href').slice(1)] = chips[i];
    function mark(id) {
      if (id === current || !byId[id]) return;
      current = id;
      for (var k in byId) byId[k].className = k === id ? 'is-on' : '';
      var chip = byId[id], half = document.getElementById(id).closest('.half');
      for (var t = 0; t < tabs.length; t++) tabs[t].className = half && tabs[t].getAttribute('href') === '#' + half.id ? 'is-on' : '';
      // keep the lit chip in view without moving the page
      var want = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
      if (strip.scrollTo) strip.scrollTo({ left: Math.max(0, want), behavior: 'auto' }); else strip.scrollLeft = Math.max(0, want);
    }
    // a tapped button stays lit until the visitor scrolls the page themselves
    var held = false;
    function hold(ev) {
      var a = ev.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1), half = byId[id] ? null : document.getElementById(id);
      if (half) for (var k in byId) { var s = document.getElementById(k); if (s && half.contains(s)) { id = k; break; } }
      held = true;
      mark(id);
    }
    function free(ev) { if (!nav.contains(ev.target)) held = false; }
    nav.addEventListener('click', hold);
    var moves = ['wheel', 'touchmove', 'mousedown', 'keydown'];
    for (var m = 0; m < moves.length; m++) window.addEventListener(moves[m], free, { passive: true });
    var seen = {};
    var watch = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) seen[entries[i].target.id] = entries[i].isIntersecting;
      if (held) return;
      for (var id in byId) if (seen[id]) { mark(id); break; }
    }, { rootMargin: '-170px 0px -55% 0px' });
    for (var id in byId) { var el = document.getElementById(id); if (el) watch.observe(el); }
  }

  try { hoursUi(); } catch (e) { /* the page already shows the full hours */ }
  try { menuUi(); } catch (e) { /* the menu reads fine without it */ }
})();
