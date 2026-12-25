(function () {
  'use strict';

  /* ------------ CHANGE YOUR HOURS AND DAYS OFF HERE ------------ */
  var FIRST_CALL = '15:00';                          /* Belgrade time */
  var LAST_CALL = '18:30';                           /* Belgrade time */
  var EVERY = 30;                                    /* minutes */
  var WORK_DAYS = [1, 2, 3, 4, 5];                   /* 1 is Monday, 7 is Sunday */
  var DAYS_OFF = ['12-31', '01-01', '01-02', '01-07'];  /* month-day, every year. For one year only: '2027-03-15' */
  var SHOW_DAYS = 10;                                /* working days on the page */
  var NOTICE = 24;                                   /* hours from now to the earliest call */
  /* -------------------------------------------------------------- */

  var $ = function (id) { return document.getElementById(id); };
  var box = $('call');
  if (!box) return;
  var W = JSON.parse($('call-words').textContent), HOME = 'Europe/Belgrade', english = document.documentElement.lang === 'en';
  var two = function (n) { return (n < 10 ? '0' : '') + n; };

  /* The browser knows when each country changes its clocks, so no hours are added by hand */
  var clocks = {};
  var read = function (t, zone) {
    clocks[zone] = clocks[zone] || new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
    var p = {};
    clocks[zone].formatToParts(new Date(t)).forEach(function (x) { p[x.type] = Number(x.value); });
    p.asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    p.key = p.year + '-' + two(p.month) + '-' + two(p.day);
    p.week = new Date(p.asUtc).getUTCDay();
    return p;
  };
  var fromBelgrade = function (y, m, d, minutes) {
    var wall = Date.UTC(y, m - 1, d, 0, minutes), t = wall;
    for (var i = 0; i < 2; i++) t = wall - (read(t, HOME).asUtc - t);
    return t;
  };

  var minutes = function (s) { return s.split(':')[0] * 60 + Number(s.split(':')[1]); };
  var freeTimes = function (now) {
    var list = [], today = read(now, HOME), days = 0;
    for (var i = 0; days < SHOW_DAYS && i < 90; i++) {
      var d = new Date(Date.UTC(today.year, today.month - 1, today.day + i)), key = d.toISOString().slice(0, 10), open = false;
      if (WORK_DAYS.indexOf(d.getUTCDay() || 7) < 0 || DAYS_OFF.indexOf(key) >= 0 || DAYS_OFF.indexOf(key.slice(5)) >= 0) continue;
      for (var m = minutes(FIRST_CALL); m <= minutes(LAST_CALL); m += EVERY) {
        var t = fromBelgrade(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), m);
        if (t >= now + NOTICE * 3600000) { list.push(t); open = true; }
      }
      if (open) days++;
    }
    return list;
  };

  var ZONES = [['America/New_York', W.zones[0]], ['America/Chicago', W.zones[1]], ['America/Denver', W.zones[2]], ['America/Los_Angeles', W.zones[3]], [HOME, W.zones[4]]];
  var zone = HOME;
  try {
    var own = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (own) {
      read(Date.now(), own);
      zone = own;
      if (!ZONES.some(function (z) { return z[0] === own; })) ZONES.unshift([own, W.own.replace('{c}', own.split('/').pop().replace(/_/g, ' '))]);
    }
  } catch (e) { zone = HOME; }
  var zoneName = function () { return ZONES.filter(function (z) { return z[0] === zone; })[0][1]; };

  var clock = function (p, belgrade) {
    if (!english || belgrade) return p.hour + ':' + two(p.minute);
    return (p.hour % 12 || 12) + ':' + two(p.minute) + (p.hour < 12 ? ' am' : ' pm');
  };
  var date = function (p) { return W.date.replace('{w}', W.days[p.week]).replace('{m}', W.months[p.month - 1]).replace('{d}', p.day); };
  var full = function (t) {
    var p = read(t, zone), b = read(t, HOME);
    var s = date(p) + W.at + clock(p) + ' ' + zoneName();
    if (zone !== HOME) s += W.which + clock(b, true) + W.inBelgrade + (b.key !== p.key ? ', ' + date(b) : '');
    return s;
  };

  var times = freeTimes(Date.now()), picked = [], day = '', how = '';
  var select = $('call-zone'), days = $('call-days'), slots = $('call-times'), chosen = $('call-chosen'), rest = $('call-rest');
  var nameField = $('c-name'), firm = $('c-firm'), phone = box.querySelector('[data-how=phone]');
  var hows = Array.prototype.slice.call(box.querySelectorAll('[data-how]'));

  var pill = function (a, b, on, act) {
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'pill';
    x.setAttribute('aria-pressed', String(on));
    x.append(a);
    if (b) x.append(document.createElement('br'), b);
    x.addEventListener('click', act);
    return x;
  };
  var message = function () {
    var dot = function (s) { return s.trim().replace(/\.+$/, ''); };
    var n = dot(nameField.value), f = dot(firm.value);
    return W.hi + (n ? W.name.replace('{n}', function () { return n; }) + W.ask.charAt(0).toUpperCase() + W.ask.slice(1) : W.ask) + (f ? W.firm + f + '. ' : '') +
      W.first + full(picked[0]) + '. ' + (picked[1] ? W.second + full(picked[1]) + '. ' : '') + (how ? W.on + W.how[how] + '.' : '');
  };
  var update = function () {
    if (!picked.length) return;
    var text = message().trim();
    $('call-text').textContent = text;
    $('call-wa').href = 'https://wa.me/18086982324?text=' + encodeURIComponent(text);
  };
  var draw = function (keep) {
    var byDay = {};
    times.forEach(function (t) { var k = read(t, zone).key; (byDay[k] = byDay[k] || []).push(t); });
    var keys = Object.keys(byDay);
    if (!byDay[day]) day = keys[0];
    days.textContent = '';
    keys.forEach(function (k, i) {
      var p = read(byDay[k][0], zone);
      var b = pill(W.short[p.week], W.chip.replace('{m}', W.monthsShort[p.month - 1]).replace('{d}', p.day), k === day, function () { day = k; draw('d' + i); });
      b.setAttribute('aria-label', date(p));
      days.append(b);
    });
    $('call-day').textContent = date(read(byDay[day][0], zone));
    slots.textContent = '';
    byDay[day].forEach(function (t, i) {
      var at = picked.indexOf(t);
      slots.append(pill(clock(read(t, zone)), at < 0 ? '' : at ? W.mark2 : W.mark1, at >= 0, function () {
        if (at >= 0) picked.splice(at, 1);
        else if (picked.length < 2) picked.push(t);
        else picked[1] = t;
        draw('t' + i);
      }));
    });
    chosen.textContent = '';
    picked.forEach(function (t, i) { var p = document.createElement('p'), s = document.createElement('strong'); s.textContent = i ? W.second : W.first; p.append(s, full(t)); chosen.append(p); });
    if (picked.length) { var h = document.createElement('p'); h.textContent = picked[1] ? W.change : W.more; chosen.append(h); }
    chosen.classList.toggle('empty', !picked.length);
    rest.hidden = !picked.length;
    phone.hidden = zone !== HOME;
    if (how === 'phone' && phone.hidden) { how = ''; press(); }
    if (keep) (keep[0] === 'd' ? days : slots).children[keep.slice(1)].focus({ preventScroll: true });
    update();
  };
  var press = function () { hows.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.how === how)); }); };

  ZONES.forEach(function (z) { var o = document.createElement('option'); o.value = z[0]; o.textContent = z[1]; select.append(o); });
  select.value = zone;
  select.addEventListener('change', function () { zone = select.value; day = picked.length ? read(picked[0], zone).key : ''; draw(); });
  hows.forEach(function (b) { b.addEventListener('click', function () { how = b.dataset.how; press(); update(); }); });
  nameField.addEventListener('input', update);
  firm.addEventListener('input', update);
  $('call-mail').addEventListener('click', function () {
    var f = $('contact-form').elements;
    if (nameField.value.trim() && !f.name.value.trim()) f.name.value = nameField.value.trim();
    window.toForm(W.need, message().trim());
  });

  $('call-plain').hidden = true;
  box.hidden = false;
  draw();
})();
