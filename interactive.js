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

/* Sparky: the chat button is a little robot. He looks around, reacts and offers help for the part being read */
(function () {
  var b = document.getElementById('cl'), chat = document.getElementById('chat'); if (!b || !chat || !window.openChat) return;
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches, face = b.querySelector('.face');
  face.innerHTML = '<span class="sk-h"><img src="images/sparky-head.webp" alt="" width="235" height="205"><svg viewBox="25 40 470 410" aria-hidden="true"><rect x="133" y="220" width="254" height="161" rx="16" fill="#0b1622"/><path d="M150 232h150l-70 60h-80z" fill="#fff" opacity=".07"/><g class="sk-p"><g class="sk-e"><rect x="172" y="246" width="52" height="68" rx="22"/><rect x="296" y="246" width="52" height="68" rx="22"/></g><path class="sk-z" d="M170 288h56M294 288h56"/><path class="sk-j" d="M168 296q30-46 60 0M292 296q30-46 60 0"/></g><path class="sk-s" d="M224 338q36 24 72 0"/><path class="sk-o" d="M218 332h84q-4 36-42 36t-42-36z"/><circle class="sk-a" cx="260" cy="75" r="34"/></svg></span>';
  var bub = document.createElement('div'); bub.className = 'sk-b'; bub.setAttribute('role', 'status'); document.body.appendChild(bub);
  var pup = b.querySelector('.sk-p'), opened = false, hideT, sleepT, busy = 0, seen = {}, count = 0, last = Date.now(), quiet = false;
  try { quiet = sessionStorage.getItem('tb-sk') === 'x'; } catch (e) {}

  function look(x, y) { pup.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }
  function wake() { b.classList.remove('nap'); clearTimeout(sleepT); sleepT = setTimeout(function () { if (!chat.classList.contains('open')) { b.classList.add('nap'); hide(); } }, 45000); }
  function hop() { if (still) return; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }
  function hide() { bub.classList.remove('on'); b.classList.remove('talk'); }
  function ask(t) {
    var first = !opened; hide(); openChat(true);
    if (t && first) setTimeout(function () { [].forEach.call(chat.querySelectorAll('.qr'), function (q) { q.remove(); }); window.handle(t); }, still ? 200 : 1000);
    else if (t) { var i = document.getElementById('ci'); if (i) i.value = t; } /* chat already going: the visitor presses send */
  }
  function say(text, picks, ms) {
    bub.innerHTML = '<button class="sk-x" type="button" aria-label="Close this tip">&times;</button><p>' + text + '</p>' + (picks ? '<div>' + picks.map(function (p) { return '<button type="button" data-ask="' + (p[1] || '') + '">' + p[0] + '</button>'; }).join('') + '</div>' : '');
    bub.classList.add('on'); b.classList.add('talk'); hop(); clearTimeout(hideT); hideT = setTimeout(hide, ms || 8000);
  }
  bub.addEventListener('click', function (e) {
    if (e.target.closest('.sk-x')) { quiet = true; try { sessionStorage.setItem('tb-sk', 'x'); } catch (_) {} hide(); return; }
    var p = e.target.closest('[data-ask]'); if (p) ask(p.getAttribute('data-ask'));
  });
  bub.addEventListener('mouseenter', function () { clearTimeout(hideT); });
  bub.addEventListener('mouseleave', function () { hideT = setTimeout(hide, 2500); });

  /* eyes follow the mouse, and look up or down while the page moves */
  addEventListener('mousemove', function (e) {
    if (busy) return; busy = 1;
    setTimeout(function () { busy = 0; }, 50);
    var r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, l = Math.hypot(x, y) || 1, k = Math.min(1, l / 120);
    look(x / l * 20 * k, y / l * 13 * k); wake();
  }, true);
  var top = scrollY, backT;
  addEventListener('scroll', function () { var d = scrollY - top; top = scrollY; if (d) look(0, d > 0 ? 12 : -12); clearTimeout(backT); backT = setTimeout(function () { look(-10, -3); }, 500); wake(); }, { passive: true });
  function blink() { if (!document.hidden) { b.classList.add('wink'); setTimeout(function () { b.classList.remove('wink'); }, 140); } setTimeout(blink, 2600 + Math.random() * 3200); }
  if (!still) setTimeout(blink, 2000);

  var hi = [['Find a workshop', 'Workshops & ages'], ['Book a demo', 'Book a free demo'], ['Fees', 'Fees']];
  b.addEventListener('mouseenter', function () { hop(); if (matchMedia('(hover:hover)').matches && !chat.classList.contains('open')) say('<b>Hi, I\'m Sparky!</b> What would you like to know?', hi, 6000); });
  new MutationObserver(function () {
    var on = chat.classList.contains('open'); b.classList.toggle('open', on);
    if (on) { opened = true; hide(); look(-14, -11); }
  }).observe(chat, { attributes: true, attributeFilter: ['class'] });

  /* one short tip for a section, only after the visitor has stayed on it */
  var age = [1, 3, 5, 7, 9].map(function (g) { return ['Grade ' + g + '–' + (g + 1), 'Grade ' + g + '–' + (g + 1)]; }), more = [['Ask me', '']], demo = [['Book a demo', 'Book a free demo']],
    tips = { workshops: ['Which grade is your child in? I will find the right workshop.', age], builds: ['Your child can build these. Which grade?', age], 'p-builds': ['Your child can build these. Which grade?', age], 'p-faq': ['Have another question? Ask me.', more], faq: ['Have another question? Ask me.', more], 'school-faq': ['From a school? I can help you start.', [['For schools', 'For schools']]], book: ['I can help you book a free demo.', demo] };
  function tip(k, a) { if (quiet || seen[k] || count > 3) return true; if (document.hidden || chat.classList.contains('open') || bub.classList.contains('on') || Date.now() - last < 12000) return; if (document.activeElement && document.activeElement.closest('form')) return; seen[k] = 1; count++; last = Date.now(); say(a[0], a[1]); }
  if ('IntersectionObserver' in window) {
    var now = '', t, eye = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { now = x.target.id; clearTimeout(t); t = setTimeout(function go() { if (now && !tip(now, tips[now])) t = setTimeout(go, 3000); }, 1800); } else if (now === x.target.id) { now = ''; clearTimeout(t); } }); }, { rootMargin: '-45% 0px -45% 0px' });
    Object.keys(tips).forEach(function (k) { var s = document.getElementById(k); if (s) eye.observe(s); });
  }
  setTimeout(function () { tip('hello', ['<b>Hi, I\'m Sparky!</b> Can I help you?', hi]); }, 14000);
  look(-10, -3); wake();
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
  /* cool-laptop: while the page rests, only the whole drone and the whole car move (cheap); their small parts
     (rotors, lights, wheels) wait, and everything stops when another window is in use or nobody touches the page for a minute */
  var MAIN = '.drone,.bob,.ul-car,.fq-r img', seen = Date.now(), away = false;
  ['pointerover', 'pointerdown', 'scroll', 'keydown', 'touchstart', 'focus'].forEach(function (e) { addEventListener(e, function () { seen = Date.now(); away = false; }, { passive: true, capture: true }); });
  addEventListener('blur', function () { away = true; });
  setInterval(function () {
    if (document.hidden || away || Date.now() - seen > 60000) return;
    /* drones-fly: only the drones keep going while the rest of the page is resting */
    var calm = root.classList.contains('tb-idle') || root.classList.contains('tb-move');
    if (n++ % 20 === 0) scan();
    list.forEach(function (a) {
      var el = a.effect.target;
      if ((calm && (!el.closest(KEEP) || (!el.matches(MAIN) && n % 6))) || el.closest('.tb-rest')) return;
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

/* picture-retry: if a photo fails to load, try it again by itself */
(function () {
  function retry(i) {
    var n = +(i.dataset.retry || 0);
    if (n > 2 || !i.getAttribute('src')) return;
    i.dataset.retry = n + 1;
    setTimeout(function () { i.src = i.getAttribute('src'); }, [1000, 4000, 10000][n]);
  }
  document.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'IMG') retry(e.target); }, true);
  [].forEach.call(document.images, function (i) { if (i.complete && !i.naturalWidth) retry(i); });
})();

/* phone-easy: on phones the round buttons wait until the main buttons at the top have moved away (Home and Workshops have their own) */
(function () {
  var c = document.querySelector('.phero .ctas'), small = matchMedia('(max-width:720px)'), t;
  if (!c || document.querySelector('.hw,.lvj')) return;
  function check() { t = 0; document.body.classList.toggle('top-cta', small.matches && c.getBoundingClientRect().bottom > 70); }
  addEventListener('scroll', function () { if (!t) t = setTimeout(check, 120); }, { passive: true });
  addEventListener('resize', check); check();
})();
