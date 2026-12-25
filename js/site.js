(function () {
  'use strict';
  var WA = 'https://wa.me/18086982324?text=';
  var $ = function (id) { return document.getElementById(id); };

  /* Email: put together here so bots don't find it in the page */
  document.querySelectorAll('[data-mail]').forEach(function (el) {
    var a = document.createElement('a');
    a.textContent = ['lesam', 'laden', 'ovicc'].join('') + String.fromCharCode(64) + ['gmail', 'com'].join('.');
    a.href = 'mailto:' + a.textContent;
    el.replaceWith(a);
  });

  /* Phone menu: close with Escape, a choice, or when focus moves on */
  var menu = document.querySelector('.phone-menu');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
    document.addEventListener('focusin', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }

  /* Header gets a background after a little scrolling */
  var header = document.querySelector('.top');
  var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window) {
    /* Round WhatsApp button: hidden where another WhatsApp button is already on the screen */
    var round = document.querySelector('.float'), busy = new Set();
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (e) { busy[e.isIntersecting ? 'add' : 'delete'](e.target); });
      round.classList.toggle('on', busy.size === 0);
    }, { rootMargin: '-100px 0px 0px 0px' });
    document.querySelectorAll('.hero, .page-head, #usluge, #kontakt, .has-wa').forEach(function (el) { watch.observe(el); });

    /* Gentle fade in, only for things that start below the screen */
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var fade = new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); fade.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -40px 0px' });
      document.querySelectorAll('main .card, main .section h2, main .stack, main .rows, main .ticks, .contact-in > *').forEach(function (el) {
        if (el.getBoundingClientRect().top > window.innerHeight && !el.closest('.fade')) { el.classList.add('fade'); fade.observe(el); }
      });
    }
  }

  /* Everything that leads to the form goes through here. It never overwrites what the visitor typed. */
  var form = $('contact-form');
  var lastNeed = '', lastText = '';
  var toForm = function (need, text) {
    var f = form.elements, old = f.message.value;
    if (need && (!f.need.value.trim() || f.need.value === lastNeed || f.need.value === f.need.defaultValue)) f.need.value = lastNeed = need;
    if (text) {
      if (lastText && old.indexOf(lastText) >= 0) f.message.value = old.replace(lastText, function () { return text; });
      else f.message.value = old.trim() ? old + '\n\n' + text : text;
      lastText = text;
    }
    form.scrollIntoView();
    ([f.name, f.contact, f.need, f.message].filter(function (x) { return !x.value.trim(); })[0] || f.message).focus({ preventScroll: true });
  };
  window.toForm = toForm;
  document.querySelectorAll('a[href="#contact-form"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); toForm(a.dataset.need); });
  });

  /* The menu writes the message */
  var note = $('note');
  if (note) {
    var picks = Array.prototype.slice.call(document.querySelectorAll('.line input'));
    var nameField = $('note-name'), wordsField = $('note-words'), bar = $('bar');

    var join = function (a) {
      if (a.length < 2) return a.join('');
      return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    };
    var chosen = function () { return picks.filter(function (p) { return p.checked; }); };
    var opening = function () {
      var name = nameField.value.trim(), c = chosen();
      return 'Hi Alexx, ' + (name ? 'this is ' + name + '. ' : '') +
        (c.length ? "I'm interested in " + join(c.map(function (p) { return p.value; })) + '. ' : '');
    };
    var message = function () {
      var c = chosen(), words = wordsField.value.trim();
      /* "slowing me down" only fits when they picked something for their own business */
      var own = c.some(function (p) { return !/^p-(freelance|partner|else)$/.test(p.id); });
      if (c.length) return opening() + (own ? "What's slowing me down: " : 'A bit more about it: ') + words;
      return opening() + (nameField.value.trim() ? 'Here' : 'here') + "'s what I need: " + words;
    };
    var update = function () {
      var text = message(), href = WA + encodeURIComponent(text), any = chosen().length > 0;
      $('note-text').textContent = wordsField.value.trim() ? text : text.trim() + ' ...';
      $('note-wa').href = href;
      $('bar-wa').href = href;
      var list = join(chosen().map(function (p) { return p.value; }));
      $('bar-text').textContent = any ? list.charAt(0).toUpperCase() + list.slice(1) + '. Add a detail' : '';
      note.classList.toggle('lit', any);
      showBar();
    };

    /* On phones the note is below the menu, so a short copy of it stays at the bottom of the screen */
    var menuSeen = false, noteSeen = false;
    var showBar = function () {
      var on = chosen().length > 0 && menuSeen && !noteSeen;
      bar.classList.toggle('on', on);
      document.documentElement.classList.toggle('has-bar', on);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { menuSeen = e[e.length - 1].isIntersecting; showBar(); }).observe($('sheet'));
      new IntersectionObserver(function (e) { noteSeen = e[e.length - 1].isIntersecting; showBar(); }, { rootMargin: '0px 0px -120px 0px' }).observe(note);
    }

    /* Screen readers hear the message after a tick, but not after every letter typed */
    var say = function (on) { return function () { $('note-text').setAttribute('aria-live', on ? 'polite' : 'off'); update(); }; };
    picks.forEach(function (p) { p.addEventListener('change', say(true)); });
    nameField.addEventListener('input', say(false));
    wordsField.addEventListener('input', say(false));
    window.addEventListener('pageshow', update); /* the browser can restore old ticks after Back */
    $('note-form').addEventListener('submit', function (e) { e.preventDefault(); });

    $('note-send').addEventListener('click', function () {
      if (nameField.value.trim()) form.elements.name.value = nameField.value.trim();
      toForm(chosen().map(function (p) { return p.dataset.name; }).join(', '), wordsField.value.trim());
    });
    update();
  }

  var T = document.documentElement.lang === 'en' ? {
    copy: 'Copy', copied: 'Copied', selected: 'Selected, now copy it',
    sending: 'Sending',
    sent: "Your message is sent. I usually reply the same day. If it's urgent, ", urgent: 'write to me on WhatsApp',
    failed: "Your message didn't go through. Your text is still here, so you can try again. ",
    link: 'Send it on WhatsApp', hi: 'Hi Alexx, this is ', need: '. I need: '
  } : {
    copy: 'Kopirajte', copied: 'Kopirano', selected: 'Označeno, sada kopirajte',
    sending: 'Šalje se',
    sent: 'Poruka je poslata. Obično odgovaram istog dana. Ako je hitno, ', urgent: 'pišite mi na WhatsApp',
    failed: 'Poruka nije poslata. Tekst je i dalje tu, pa možete da pokušate ponovo. ',
    link: 'Pošaljite je na WhatsApp', hi: 'Zdravo Alexx, ja sam ', need: '. Treba mi: '
  };

  /* Copy buttons */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.setAttribute('aria-live', 'polite');
    b.addEventListener('click', function () {
      var from = $(b.dataset.copy), done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = T.copy; }, 2500); };
      var select = function () { window.getSelection().selectAllChildren(from); done(T.selected); };
      if (navigator.clipboard) navigator.clipboard.writeText(from.textContent).then(function () { done(T.copied); }, select); else select();
    });
  });

  /* Print buttons: only the part they belong to goes on paper */
  document.querySelectorAll('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () {
      var part = $(b.dataset.print), page = document.body.classList, always = page.contains('print-part');
      part.classList.add('prints');
      page.add('print-part');
      if (!always) window.addEventListener('afterprint', function () { part.classList.remove('prints'); page.remove('print-part'); }, { once: true });
      window.print();
    });
  });

  /* Contact form */
  if (form) {
    var button = form.querySelector('button[type=submit]'), label = button.textContent, status = $('form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = T.sending;
      status.hidden = true;
      var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: stop.signal })
        .then(function (r) {
          if (!r.ok) throw new Error('not sent');
          form.reset();
          var w = document.createElement('a');
          w.href = document.querySelector('.float').href;
          w.target = '_blank';
          w.rel = 'noopener';
          w.textContent = T.urgent;
          status.textContent = T.sent;
          status.append(w, '.');
        })
        .catch(function () {
          var f = form.elements, a = document.createElement('a');
          a.href = WA + encodeURIComponent(T.hi + f.name.value.trim() + T.need + f.need.value.trim() + '. ' + f.message.value.trim());
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = T.link;
          status.textContent = T.failed;
          status.appendChild(a);
        })
        .then(function () {
          clearTimeout(timer);
          button.disabled = false;
          button.textContent = label;
          status.hidden = false;
          status.focus();
        });
    });
  }
})();
