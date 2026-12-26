(function () {
  'use strict';
  var text = document.getElementById('v-text');
  if (!text) return;
  var sec = document.getElementById('v-sec'), note = document.getElementById('v-note'), box = document.getElementById('v-result'), wait;
  /* 150 words a minute. A phone number is read one digit at a time. */
  var count = function (t) {
    return t.split(/\s+/).reduce(function (n, w) {
      if (!/[0-9a-z\u00c0-\u024f]/i.test(w)) return n;
      var d = w.replace(/\D/g, '');
      return n + (d.length > 2 && !/[a-z]/i.test(w) ? d.length : 1);
    }, 0);
  };
  var update = function () {
    var s = Math.round(count(text.value) * 0.4);
    sec.textContent = s + (s === 1 ? ' second' : ' seconds');
    note.textContent = !text.value.trim() ? '' : s <= 20 ? 'Good. People will hear all of it.' : s <= 30 ? 'A bit long. Can one sentence go?' : 'Too long. Keep the name, what to leave and when you’ll call.';
  };
  text.addEventListener('input', function () {
    update();
    /* screen readers hear the result after a pause, not after every letter */
    box.removeAttribute('aria-live'); clearTimeout(wait);
    wait = setTimeout(function () { box.setAttribute('aria-live', 'polite'); update(); }, 900);
  });
  update();
})();
