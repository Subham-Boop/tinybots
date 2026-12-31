/* tbMail: every form uses this. It writes an email (and the same WhatsApp message) with the visitor's
   details filled in. The address and number come from CONFIG in each page. Nothing is sent until they press send. */
window.tbMail = function (subject, body) {
  var mail = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent((body + '\n').replace(/\n/g, '\r\n'));
  var esc = function (u) { return u.replace(/'/g, '%27'); };
  return { mail: esc(mail), wa: esc('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(body)), open: function () { location.href = esc(mail); } };
};

/* enquiry-sheet: paste the Google web app link between the quotes. While it is empty, the forms
   work as before and open a ready-written email. If saving ever fails, they do the same. */
window.TB_SHEET = '';
window.tbSave = function (form, data, button, resume) {
  if (!window.TB_SHEET) return Promise.resolve(false);
  var old = button && button.innerHTML, stop = window.AbortController ? new AbortController() : null;
  if (button) { button.disabled = true; button.textContent = 'Sending…'; }
  var timer = setTimeout(function () { if (stop) stop.abort(); }, resume ? 90000 : 20000);
  data['Came from'] = ({ index: 'Home', home: 'Home', labs: 'Workshops', method: 'Method', schools: 'Schools', showcase: 'Showcase', stories: 'Stories', careers: 'Careers' }[document.body.dataset.page] || 'Website') + (form.chat ? ' (chatbot)' : '');
  return fetch(window.TB_SHEET, { method: 'POST', body: JSON.stringify({ form: form.name || form, data: data, file: resume || undefined }), signal: stop ? stop.signal : undefined })
    .then(function (r) { return r.json(); }).then(function (r) { return !!r.ok; }).catch(function () { return false; })
    .then(function (ok) { clearTimeout(timer); if (button) { button.disabled = false; button.innerHTML = old; } return ok; });
};

/* TinyBots: learning journey, enquiry cards and tap-to-enlarge photos */
(function () {
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* Learning journey: cards and grade bar move together */
  all('.hs-spec').forEach(function (list) {
    var cards = all('li', list), box = list.parentNode.querySelector('.hs-grades'), now = -1, timer, held = false;
    if (box) box.classList.add('live');
    function go(k) {
      now = k;
      cards.forEach(function (c, i) { c.classList.toggle('now', i === k); });
      if (box) box.style.setProperty('--f', (k + 1) / cards.length * 100 + '%');
    }
    function stop() { clearInterval(timer); timer = 0; }
    function play() { if (!timer && !held && !still) timer = setInterval(function () { go((now + 1) % cards.length); }, 2400); }
    cards.forEach(function (c, i) {
      c.tabIndex = 0;
      c.addEventListener('mouseenter', function () { stop(); go(i); });
      c.addEventListener('focus', function () { stop(); go(i); });
      c.addEventListener('click', function () { held = true; stop(); go(i); });
    });
    list.addEventListener('mouseleave', play);
    go(0);
    new IntersectionObserver(function (e) { e[0].isIntersecting ? play() : stop(); }, { threshold: .3 }).observe(list);
  });

  /* Programme cards open the school form with the topic filled in */
  all('.hs-ec').forEach(function (card) {
    var name = card.querySelector('h3').textContent.trim(), text = card.querySelector('.ec-b');
    var ask = document.createElement('span'); ask.className = 'tb-ask'; ask.textContent = 'Enquire now'; text.appendChild(ask);
    card.tabIndex = 0; card.setAttribute('role', 'button'); card.setAttribute('aria-label', 'Enquire about ' + name);
    function open() {
      if (window.setBkTab) window.setBkTab('biz');
      var m = document.getElementById('z_msg'), f = document.getElementById('book');
      if (m) { m.value = 'We are interested in ' + name + '.'; m.dispatchEvent(new Event('input', { bubbles: true })); }
      if (f) f.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    }
    card.addEventListener('click', open);
    card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* Tap a photo to see it large */
  var box = document.createElement('div'); box.className = 'tb-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML = '<button class="tb-x" aria-label="Close">&times;</button><button class="tb-p" aria-label="Previous photo">&lsaquo;</button><figure><img alt=""><figcaption></figcaption></figure><button class="tb-n" aria-label="Next photo">&rsaquo;</button>';
  document.body.appendChild(box);
  var pic = box.querySelector('img'), cap = box.querySelector('figcaption'), set = [], at = 0, back;
  function show(k) { at = (k + set.length) % set.length; var i = set[at]; pic.src = i.src; pic.alt = i.alt; cap.textContent = i.alt.replace(' at a TinyBots workshop', ''); }
  function shut() { box.classList.remove('on'); document.documentElement.style.overflow = ''; if (back) back.focus({ preventScroll: true }); }
  var SEL = '.sp-card img,.ph-art img,.ph-bi img,.cb-photo img';
  all(SEL).forEach(function (i) { if (!i.closest('.sp-dup')) { i.parentNode.tabIndex = 0; } i.parentNode.setAttribute('data-tbz', ''); });
  function open(i) {
    var home = i.closest('section');
    set = all(SEL, home).filter(function (x) { return !x.closest('.sp-dup'); });
    back = i.parentNode; box.classList.add('on'); document.documentElement.style.overflow = 'hidden';
    show(Math.max(0, set.map(function (x) { return x.src; }).indexOf(i.src)));
    box.querySelector('.tb-x').focus();
  }
  document.addEventListener('click', function (e) { var z = e.target.closest('[data-tbz]'); if (z && !e.target.closest('a')) open(z.querySelector('img')); });
  document.addEventListener('keydown', function (e) {
    if (box.classList.contains('on')) { if (e.key === 'Escape') shut(); if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); }
    else if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-tbz')) open(e.target.querySelector('img'));
  });
  box.addEventListener('click', function (e) {
    if (e.target.closest('.tb-p')) show(at - 1); else if (e.target.closest('.tb-n')) show(at + 1); else if (!e.target.closest('figure')) shut();
  });
})();

/* Light page: rest animations that are off screen, or when nobody is using the page */
(function () {
  var root = document.documentElement, timer;
  if ('IntersectionObserver' in window) {
    var eye = new IntersectionObserver(function (list) {
      list.forEach(function (x) { x.target.classList.toggle('tb-rest', !x.isIntersecting); });
    }, { rootMargin: '300px' });
    [].forEach.call(document.querySelectorAll('section,footer,.drones'), function (s) { if (!s.querySelector('section')) eye.observe(s); });
  }
  function rest() { root.classList.add('tb-idle'); }
  function wake() { root.classList.remove('tb-idle'); clearTimeout(timer); timer = setTimeout(rest, 4000); }
  /* quiet-page: moving the mouse no longer restarts the animations, and scrolling pauses them */
  var moving;
  addEventListener('scroll', function () {
    if (!moving) root.classList.add('tb-move');
    clearTimeout(moving); moving = setTimeout(function () { moving = 0; root.classList.remove('tb-move'); }, 180);
  }, { passive: true });
  ['scroll', 'touchstart', 'keydown', 'focus'].forEach(function (e) { addEventListener(e, wake, { passive: true, capture: true }); });
  addEventListener('blur', rest);
  wake();
})();

/* Little car drives along the underline */
(function () {
  function fit() {
    [].forEach.call(document.querySelectorAll('.ul-car'), function (c) {
      var p = c.offsetParent; if (p) c.style.setProperty('--run', (p.offsetWidth - parseFloat(getComputedStyle(c).fontSize) * .9) + 'px');
    });
  }
  fit(); addEventListener('load', fit); addEventListener('resize', fit);
})();

/* Calm page: skip the heavy effects that follow the mouse (the robot's eyes still do) */
(function () {
  var last = 0, small = function (e) { return !e.buttons && e.pointerType !== 'touch'; };
  addEventListener('pointermove', function (e) { if (small(e)) e.stopImmediatePropagation(); }, true);
  addEventListener('mousemove', function (e) {
    if (!small(e)) return;
    if (scrollY > 900 || e.timeStamp - last < 90) e.stopImmediatePropagation(); else last = e.timeStamp;
  }, true);
})();

/* Run the endless animations together at 20 frames a second instead of 60 */
(function () {
  if (!document.getAnimations || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var list = [], root = document.documentElement, STEP = 50, n = 0, KEEP = '.drone,.ul-car,.fq-r,.wm';
  function scan() {
    list = document.getAnimations().filter(function (a) {
      var t = a.effect && a.effect.getTiming && a.effect.getTiming();
      return a.animationName && t && t.iterations === Infinity && a.effect.target && !a.effect.target.closest('.inv-kid,.sp-track,.ft'); /* the young inventor and the photo strip never stop */
    });
    list.forEach(function (a) { if (a.playState === 'running') a.pause(); });
  }
  setInterval(function () {
    if (document.hidden) return;
    /* drones-fly: only the drones keep going while the rest of the page is resting */
    var calm = root.classList.contains('tb-idle') || root.classList.contains('tb-move');
    if (n++ % 20 === 0) scan();
    list.forEach(function (a) {
      var el = a.effect.target;
      if ((calm && !el.closest(KEEP)) || el.closest('.tb-rest')) return;
      a.currentTime = (a.currentTime || 0) + STEP;
    });
  }, STEP);
})();

/* Remember if the visitor is a parent or a school, so the right brochure link shows on every page */
(function () {
  var page = location.pathname.split('/').pop().replace('.html', ''), who = '';
  if (document.querySelector('.aud')) return;
  try { who = localStorage.getItem('tb-aud') || ''; } catch (e) {}
  if (page === 'labs' || (page !== 'schools' && who === 'parents')) document.documentElement.classList.add('aud-p');
})();

/* Pictures stay in place: nothing on the page can be dragged around with the mouse */
document.addEventListener('dragstart', function (e) {
  var t = e.target;
  if (t && t.closest && t.closest('input,textarea')) return;
  e.preventDefault();
}, true);
