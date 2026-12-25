(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var box = $('check-box');
  if (!box) return;
  var W = JSON.parse(box.dataset.words);
  var step = $('check-step'), end = $('check-end'), nameField = $('check-name');

  /* The questions are read from the plain list on the page */
  var items = Array.prototype.map.call($('check-list').querySelectorAll('li'), function (li) {
    var hint = li.querySelector('.hint');
    return {
      q: li.querySelector('h2').textContent, hint: hint ? hint.textContent : '', fix: li.querySelector('.fix').textContent,
      miss: li.dataset.miss, why: li.dataset.why, test: li.dataset.test, no: li.dataset.no, ns: li.dataset.ns
    };
  });
  var ORDER = [0, 3, 6, 7, 5, 1, 2, 4];
  var OFFLINE = [6, 7];

  /* Answers live only here, until the page is closed */
  var site = '', answers = {}, at = -1, lastAuto = '';

  var el = function (tag, text, cls) {
    var x = document.createElement(tag);
    if (text) x.textContent = text;
    if (cls) x.className = cls;
    return x;
  };
  var asked = function () { return site === 'no' ? OFFLINE : items.map(function (_, i) { return i; }); };
  var focus = function (x) {
    x.focus({ preventScroll: true });
    var top = box.getBoundingClientRect().top;
    if (top < 80 || top > window.innerHeight * 0.6) window.scrollBy(0, top - 92);
  };

  var show = function (move) {
    var list = asked(), first = at < 0, q = first ? { q: W.site, hint: '' } : items[list[at]];
    var chosen = first ? site : answers[list[at]];
    step.textContent = '';
    step.appendChild(el('p', first ? W.first : W.of.replace('{n}', at + 1).replace('{t}', list.length), 'count'));
    var h = el('h2', q.q);
    h.id = 'check-q';
    h.tabIndex = -1;
    step.appendChild(h);
    if (q.hint) step.appendChild(el('p', q.hint));
    var row = el('div', '', 'answers');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-labelledby', 'check-q');
    (first ? ['yes', 'no'] : ['yes', 'no', 'ns']).forEach(function (a) {
      var b = el('button', W[a], 'btn');
      b.type = 'button';
      b.dataset.answer = a;
      b.setAttribute('aria-pressed', String(chosen === a));
      b.addEventListener('click', function () {
        if (first) site = a; else answers[list[at]] = a;
        at++;
        if (at < asked().length) show(true); else finish();
      });
      row.appendChild(b);
    });
    step.appendChild(row);
    if (!first) {
      var back = el('button', W.back, 'link');
      back.type = 'button';
      back.addEventListener('click', function () { at--; show(true); });
      step.appendChild(back);
    }
    end.hidden = true;
    step.hidden = false;
    if (move) focus(h);
  };

  /* No comes before Not sure, and each group keeps the order of importance */
  var found = function () {
    var list = asked(), pick = function (a) {
      return ORDER.filter(function (i) { return list.indexOf(i) >= 0 && answers[i] === a; });
    };
    return pick('no').concat(pick('ns')).slice(0, 3);
  };
  var cameUp = function () {
    var lines = found().map(function (i) { return answers[i] === 'no' ? items[i].no : items[i].ns; });
    if (site === 'no') lines.unshift(W.nositeS);
    return lines.length ? W.came + lines.map(function (l, i) { return (i + 1) + '. ' + l; }).join(' ') + ' ' : W.none;
  };
  var business = function () {
    var b = nameField.value.trim().replace(/\.+$/, '');
    return b ? W.my.replace('{b}', function () { return b; }) : '';
  };
  var link = function () {
    $('check-wa').href = 'https://wa.me/18086982324?text=' + encodeURIComponent(W.hi + business() + cameUp() + W.end);
  };

  var finish = function () {
    var list = found(), clear = !list.length && site === 'yes', anyNo = list.some(function (i) { return answers[i] === 'no'; });
    $('check-title').textContent = clear ? W.ok : anyNo || site === 'no' ? W.result : W.look;
    $('check-ok').hidden = !clear;
    $('check-site').hidden = site !== 'no';
    var ol = $('check-found');
    ol.textContent = '';
    list.forEach(function (i) {
      var it = items[i], unsure = answers[i] === 'ns', li = el('li'), d = el('div');
      d.appendChild(el('h3', unsure ? W.ns + ': ' + it.q : it.miss));
      d.appendChild(el('p', it.why));
      if (unsure) d.appendChild(el('p', W.test + it.test));
      d.appendChild(el('p', (unsure ? W.ifno : W.todo) + it.fix, 'do'));
      li.appendChild(d);
      ol.appendChild(li);
    });
    link();
    step.hidden = true;
    end.hidden = false;
    focus($('check-title'));
  };

  nameField.addEventListener('input', link);
  $('check-back').addEventListener('click', function () { at = asked().length - 1; show(true); });
  $('check-again').addEventListener('click', function () { site = ''; answers = {}; at = -1; show(true); });

  /* Adds the result to the message field and keeps everything the visitor typed */
  $('check-form').addEventListener('click', function () {
    var f = $('contact-form').elements, text = (business() + cameUp()).trim(), now = f.message.value;
    if (lastAuto && now.indexOf(lastAuto) >= 0) f.message.value = now.replace(lastAuto, function () { return text; });
    else f.message.value = now.trim() ? now + '\n\n' + text : text;
    lastAuto = text;
    $('kontakt').scrollIntoView();
    (f.name.value ? f.contact : f.name).focus({ preventScroll: true });
  });

  $('check-list').hidden = true;
  show(false);
})();
