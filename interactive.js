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
