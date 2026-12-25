(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var box = $('demo');
  if (!box) return;
  var W = JSON.parse($('demo-words').textContent);

  /* The word rules. A star at the end means any ending. Letters like č and š are read as c and s. */
  var RULES = document.documentElement.lang === 'en' ? {
    urgent: ['water', 'leak*', 'flood*', 'today', 'tonight', 'urgent', 'emergency', 'asap', 'right away', 'immediately', 'no heat', 'no hot water', 'no power', 'smoke', 'sparks', 'burst', 'dangerous'],
    quote: ['quote*', 'estimate*', 'price*', 'cost*', 'how much', 'new system', 'new roof', 'replace*', 'install*'],
    question: ['do you', 'are you open', 'hours', 'what time', 'warranty', 'invoice', 'question', 'reschedule', 'my appointment']
  } : {
    urgent: ['curi', 'cure', 'curenj*', 'voda', 'vode', 'vodu', 'prokisnjava*', 'procur*', 'poplav*', 'danas', 'veceras', 'hitno', 'odmah', 'ne greje', 'ne hladi', 'nema grejanja', 'dim', 'varnic*', 'opasno'],
    quote: ['ponud*', 'cena', 'cenu', 'cene', 'cenovnik', 'kosta*', 'procen*', 'zamen*', 'ugradnj*', 'ugradi*', 'nova klima', 'novi krov', 'predracun*'],
    question: ['radno vreme', 'radite', 'garancij*', 'racun*', 'pitanje', 'termin*', 'dolazite']
  };
  var plain = function (s) {
    var low = s.toLowerCase(), out = low.replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'd');
    return { shown: low.length === s.length ? low : out, text: out };
  };
  var sort = function (message) {
    var m = plain(message), hits = {}, best = [];
    Object.keys(RULES).forEach(function (type) {
      hits[type] = [];
      RULES[type].forEach(function (word) {
        var found = new RegExp('(^|[^a-z0-9])(' + word.replace('*', '[a-z]*') + ')(?![a-z0-9])').exec(m.text);
        if (!found) return;
        var from = found.index + found[1].length, w = m.shown.slice(from, from + found[2].length);
        hits[type].push({ at: from, word: w });
      });
    });
    var top = Math.max.apply(null, Object.keys(hits).map(function (t) { return hits[t].length; }));
    if (top) best = Object.keys(hits).filter(function (t) { return hits[t].length === top; });
    if (best.length === 1) {
      var words = hits[best[0]].sort(function (a, b) { return a.at - b.at; }).map(function (h) { return h.word; });
      return { type: best[0], why: W.why[best[0]] + words.join(', ') + '.' };
    }
    if (!message) return { type: 'person', why: W.whyempty };
    if (!best.length) return { type: 'person', why: W.whynone };
    return { type: 'person', why: W.whytie.replace('{a}', W.types[best[0]]).replace('{b}', W.types[best[1]]) };
  };

  var form = $('demo-form'), nameField = $('d-name'), phoneField = $('d-phone'), textField = $('d-text');
  var steps = $('demo-steps'), next = $('demo-next'), record = $('demo-record'), send = $('demo-send');
  var pills = Array.prototype.slice.call(form.querySelectorAll('[data-example]'));
  var now = null, at = 0;

  /* Everything a visitor types is added as plain text, never as code */
  var el = function (tag, text, cls) {
    var x = document.createElement(tag);
    if (text) x.textContent = text;
    if (cls) x.className = cls;
    return x;
  };
  var button = function (text, act) {
    var b = el('button', text, 'pill');
    b.type = 'button';
    b.addEventListener('click', act);
    return b;
  };
  var cell = function (key, text) {
    var d = record.querySelector('[data-cell=' + key + ']');
    d.textContent = text;
    d.parentNode.classList.add('new');
  };
  var fill = function (text, name) { return text.replace('{n}', function () { return name; }); };

  var replyStep = function (d) {
    var words = fill(now.name ? W.hi : W.hi0, now.first) + W.reply[now.type];
    var draft = el('p', words, 'draft'), row = el('div', '', 'pills'), note = el('p');
    note.setAttribute('role', 'status');
    var ask = function () {
      row.textContent = '';
      row.append(
        button(W.good, function () { row.textContent = ''; note.textContent = W.ok; next.focus({ preventScroll: true }); }),
        button(W.change, function () {
          var f = el('div', '', 'field'), l = el('label', W.edit), t = el('textarea');
          t.id = l.htmlFor = 'd-reply';
          t.value = draft.textContent;
          t.maxLength = 1000;
          f.append(l, t);
          draft.replaceWith(f);
          row.textContent = '';
          row.append(button(W.done, function () { draft.textContent = t.value.trim() || words; f.replaceWith(draft); ask(); row.firstChild.focus(); }));
          t.focus();
        })
      );
    };
    ask();
    d.append(draft, row, note, el('p', W.s4));
  };

  var show = function () {
    var li = el('li'), d = el('div');
    record.querySelectorAll('.new').forEach(function (x) { x.classList.remove('new'); });
    d.append(el('h3', W.steps[at]));
    if (at === 0) {
      cell('time', W.time);
      cell('name', now.name || W.noname);
      cell('phone', now.phone || W.nophone);
      cell('need', now.text ? (now.text.length > 180 ? now.text.slice(0, 180) + ' ...' : now.text) : W.notext);
      d.append(el('p', W.s1));
    } else if (at === 1) {
      var p = el('p');
      p.append(el('span', W.types[now.type], 'tag'));
      d.append(p, el('p', now.why));
      cell('type', W.types[now.type]);
    } else if (at === 2) {
      d.append(el('p', W.owner[now.type] + '.', 'do'), el('p', W.s3));
      if (!now.phone) d.append(el('p', W.s3phone));
      cell('owner', W.owner[now.type]);
    } else if (at === 3) {
      replyStep(d);
    } else {
      d.append(el('p', W.s5), el('p', fill(W.remind[now.type], now.first || W.who0), 'do'));
      cell('remind', W.remindcell);
      $('demo-ask').hidden = false;
    }
    li.append(d);
    steps.append(li);
    at++;
    next.textContent = at < 5 ? W.next : W.again;
    next.classList.toggle('main', at < 5);
    /* keep the new step and the button on the screen */
    var low = next.getBoundingClientRect().bottom - window.innerHeight + 24, high = li.getBoundingClientRect().top - 96;
    if (high < 0 || low > 0) window.scrollBy(0, high < 0 ? high : Math.min(low, high));
  };

  var clear = function () {
    steps.textContent = '';
    record.hidden = false;
    record.querySelectorAll('.new').forEach(function (x) { x.classList.remove('new'); });
    record.querySelectorAll('dd').forEach(function (d) { d.textContent = W.notyet; });
    $('demo-ask').hidden = true;
    $('demo-wait').hidden = false;
    next.hidden = true;
    send.textContent = W.send;
    send.classList.add('main');
    at = 0;
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clear();
    var name = nameField.value.trim(), text = textField.value.trim();
    now = sort(text);
    now.name = name;
    now.first = name.split(/\s+/)[0].slice(0, 40);
    now.phone = phoneField.value.trim();
    now.text = text;
    $('demo-wait').hidden = true;
    send.textContent = W.resend;
    send.classList.remove('main');
    next.hidden = false;
    show();
    next.focus({ preventScroll: true });
  });
  next.addEventListener('click', function () {
    if (at < 5) { show(); return; }
    clear();
    send.focus({ preventScroll: true });
    form.scrollIntoView();
  });
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      var e = W.examples[p.dataset.example];
      nameField.value = e[0];
      phoneField.value = e[1];
      textField.value = e[2];
      pills.forEach(function (x) { x.setAttribute('aria-pressed', String(x === p)); });
      clear();
    });
  });
  form.addEventListener('input', function () { pills.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); });

  /* What they copy by hand, ready for WhatsApp or the form */
  var week = $('d-week');
  var link = function () { $('demo-wa').href = 'https://wa.me/18086982324?text=' + encodeURIComponent(W.wa + week.value.trim()); };
  week.addEventListener('input', link);
  window.addEventListener('pageshow', link);
  $('demo-mail').addEventListener('click', function () { window.toForm(W.need, W.form + week.value.trim()); });

  $('demo-story').hidden = true;
  box.hidden = false;
  clear();
})();
