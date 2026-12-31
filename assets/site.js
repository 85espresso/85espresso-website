// eighty five website, trial3_291226.
// 1. "Open now" line and the hours table, in Melbourne time, from the hours the build wrote on <body>.
// 2. Hides a dated notice (holiday hours) once its last day has passed.
// 3. On the menu page, lights up Food or Drinks, whichever you are in.
// 4. On the menu page, a tapped photo opens big, with the rest of that item's photos to swipe through.
// 5. On the menu page, the Photos switch hides or shows the photos, and remembers the choice on that phone or computer.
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
  function specialOn(date) {
    for (var i = 0; i < H.special.length; i++) {
      if (date >= H.special[i].from && date <= H.special[i].to) return H.special[i];
    }
    return null;
  }
  function hoursFor(day) {
    var s = specialOn(day.date);
    return s ? [s.opens, s.closes] : H.days[day.day] || null;
  }

  function hoursUi() {
    if (!H || !window.Intl) return;
    var today = melbourne(0), tomorrow = melbourne(1), h = hoursFor(today), next = hoursFor(tomorrow);

    // While holiday hours run every row shows them; the day after they end every row goes back to normal.
    var rows = document.querySelectorAll('tr[data-day]'), holiday = specialOn(today.date);
    for (var i = 0; i < rows.length; i++) {
      var name = rows[i].getAttribute('data-day'), r = holiday ? [holiday.opens, holiday.closes] : H.days[name];
      if (name === today.day) rows[i].className = 'is-today';
      if (r) rows[i].cells[1].textContent = clock(r[0]) + ' to ' + clock(r[1]);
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
    var tabs = document.querySelectorAll('.menu-nav .tabs a'), drinks = document.getElementById('drinks');
    if (tabs.length !== 2 || !drinks) return;
    function mark() {
      var on = drinks.getBoundingClientRect().top < window.innerHeight * 0.4 ? 1 : 0;
      tabs[on].className = 'is-on';
      tabs[1 - on].className = '';
    }
    window.addEventListener('scroll', mark, { passive: true });
    mark();
  }

  function switchUi() {
    var b = document.querySelector('.pics-switch');
    if (!b) return;
    function set(on) {
      // keep what is being read in the same place: the rows get shorter or taller above it
      var rows = document.querySelectorAll('.half .mi, .half .sec-title'), nav = document.querySelector('.menu-nav').getBoundingClientRect().bottom, stay = null, was = 0;
      for (var i = 0; i < rows.length && !stay; i++) if (rows[i].getBoundingClientRect().top >= nav) stay = rows[i];
      if (stay) was = stay.getBoundingClientRect().top;
      document.body.classList.toggle('pics-off', !on);
      b.setAttribute('aria-checked', String(on));
      if (stay && window.scrollY > 0 && was < window.innerHeight) window.scrollBy({ top: stay.getBoundingClientRect().top - was, behavior: 'instant' });
    }
    var kept = null;
    try { kept = localStorage.getItem('menu-photos'); } catch (e) { /* private window: just don't remember */ }
    if (kept === 'off') set(false);
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-checked') !== 'true';
      set(on);
      try { localStorage.setItem('menu-photos', on ? 'on' : 'off'); } catch (e) { /* as above */ }
    });
  }

  function photosUi() {
    var links = document.querySelectorAll('.mi-pic[data-photos]');
    if (!links.length || !window.HTMLDialogElement) return;   // very old browsers just follow the link to the big photo
    function make(tag, cls, words) { var x = document.createElement(tag); x.className = cls; if (words) x.setAttribute('aria-label', words); if (tag === 'button') x.type = 'button'; return x; }
    var box = make('dialog', 'viewer'), strip = make('div', 'viewer-strip'), foot = make('div', 'viewer-foot'), name = make('p', 'viewer-name'), count = make('p', 'viewer-count'), names = [];
    var shut = make('button', 'viewer-btn viewer-shut', 'Close'), prev = make('button', 'viewer-btn viewer-prev', 'Previous photo'), next = make('button', 'viewer-btn viewer-next', 'Next photo'), total = 0;
    shut.textContent = '\u00d7'; prev.textContent = '\u2039'; next.textContent = '\u203a';
    strip.tabIndex = -1;
    count.setAttribute('aria-live', 'polite');
    foot.appendChild(name); foot.appendChild(count);
    [strip, foot, prev, next, shut].forEach(function (x) { box.appendChild(x); });
    document.body.appendChild(box);

    function at() { return Math.round(strip.scrollLeft / (strip.clientWidth || 1)); }
    function show() {
      var n = at();
      name.textContent = names[n] || names[0];
      count.textContent = total > 1 ? (n + 1) + ' of ' + total : '';
      // dimmed, not disabled: a disabled button that has the focus swallows the arrow keys
      prev.setAttribute('aria-disabled', n <= 0); next.setAttribute('aria-disabled', n >= total - 1);
    }
    function go(by) { strip.scrollTo({ left: (at() + by) * strip.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    function open(link) {
      var list = link.getAttribute('data-photos').split(' '), title = link.getAttribute('data-name');
      total = list.length;
      names = link.getAttribute('data-captions') ? link.getAttribute('data-captions').split('|') : [title];   // two drinks on one line: each photo has its own name
      strip.textContent = '';
      list.forEach(function (src, i) {
        var im = document.createElement('img');
        im.src = src; im.width = 1000; im.height = 1000;
        im.alt = (names[i] || title) + (total > 1 ? ', photo ' + (i + 1) + ' of ' + total : '');
        strip.appendChild(im);
      });
      box.setAttribute('aria-label', title);
      prev.hidden = next.hidden = total < 2;
      box.showModal();
      document.documentElement.classList.add('viewer-on');
      strip.scrollLeft = 0;
      show();
    }
    for (var i = 0; i < links.length; i++) links[i].addEventListener('click', function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      open(this);
    });
    strip.addEventListener('scroll', show, { passive: true });
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    shut.addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (ev) { if (ev.target === box) box.close(); });
    box.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); } if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); } });
    box.addEventListener('close', function () { document.documentElement.classList.remove('viewer-on'); });
  }

  try { switchUi(); } catch (e) { /* the photos just stay on */ }
  try { photosUi(); } catch (e) { /* a tapped photo still opens as a plain picture */ }
  try { hoursUi(); } catch (e) { /* the page already shows the full hours */ }
  try { menuUi(); } catch (e) { /* the menu reads fine without it */ }
})();
