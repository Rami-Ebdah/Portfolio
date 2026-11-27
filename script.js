{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* Runs `start` while `el` is on screen and `stop` when it leaves, so animations don't burn battery off-screen. */
const whileVisible = (el, start, stop) => {
  new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(el);
};

/* ---------- platform-aware shortcut label ---------- */
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
if (isMac) $$('.kbd-key').forEach(k => { k.textContent = '⌘ K'; });

/* ---------- mobile menu ---------- */
const menuBtn = $('#menuBtn'), siteLinks = $('#siteLinks');
const setMenu = open => {
  siteLinks.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menuBtn.addEventListener('click', () => setMenu(!siteLinks.classList.contains('open')));
$$('a', siteLinks).forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && siteLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });

/* ---------- projects: filter the cards already in the HTML ---------- */
const cardsEl = $('#cards'), countEl = $('#count');
const cards = $$('.card', cardsEl);
const applyFilter = f => {
  let n = 0;
  cards.forEach(c => { const show = f === 'all' || c.dataset.f === f; c.hidden = !show; if (show) n++; });
  cardsEl.classList.toggle('filtered', f !== 'all');
  countEl.textContent = `${String(n).padStart(2, '0')} project${n === 1 ? '' : 's'}`;
};
$$('.filters .chip').forEach(b => b.addEventListener('click', () => {
  $$('.filters .chip').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  applyFilter(b.dataset.f);
}));

if (!reduce) cards.forEach(card => {
  card.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    card.style.transform = `perspective(900px) rotateY(${x*6}deg) rotateX(${-y*6}deg) translateY(-2px)`;
  });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
});

/* ---------- request token through the layers ---------- */
const arch = $('.arch'), token = $('.token'), layers = $$('.layers li');
if (!reduce && arch && token) {
  let i = 0, dir = 1, timer = null;
  const step = () => {
    const a = arch.getBoundingClientRect(), r = layers[i].getBoundingClientRect();
    token.style.opacity = 1;
    token.style.transition = 'top .6s ease';
    token.style.top = (r.top - a.top + r.height / 2 - 7) + 'px';
    layers.forEach((l, k) => l.classList.toggle('hot', k === i));
    if (i === layers.length - 1) dir = -1; else if (i === 0) dir = 1;
    i += dir;
  };
  whileVisible(arch, () => { if (!timer) { step(); timer = setInterval(step, 1100); } },
                     () => { clearInterval(timer); timer = null; });
}

/* ---------- portrait tilt ---------- */
const ph = $('.ph');
if (!reduce && ph) {
  const host = $('#portrait');
  host.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    ph.style.transform = `perspective(900px) rotateY(${x*8}deg) rotateX(${-y*8}deg)`;
  });
  host.addEventListener('pointerleave', () => { ph.style.transform = ''; });
}

/* ---------- workplaces ring ---------- */
const ring = $('#ring');
if (ring) {
  const dots = $$('.logo-dot', ring), items = $$('#orgs li');
  let angle = -90, drag = null, moved = 0, hover = false, raf = 0;
  const vel = reduce ? 0 : 0.08;
  const place = () => {
    const R = ring.clientWidth * 0.42;
    dots.forEach((d, i) => {
      const a = (angle + i * 360 / dots.length) * Math.PI / 180;
      d.style.transform = `translate(${Math.cos(a)*R}px, ${Math.sin(a)*R}px)`;
    });
  };
  const centre = e => { const r = ring.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height/2, e.clientX - r.left - r.width/2) * 180 / Math.PI; };
  ring.addEventListener('pointerdown', e => { drag = { a: centre(e), start: angle }; moved = 0; ring.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!drag) return; const d = centre(e) - drag.a; moved = Math.max(moved, Math.abs(d)); angle = drag.start + d; place(); });
  addEventListener('pointerup', () => { drag = null; ring.classList.remove('drag'); });
  ring.addEventListener('pointerenter', () => { hover = true; });
  ring.addEventListener('pointerleave', () => { hover = false; });
  ring.addEventListener('focusin', () => { hover = true; });
  ring.addEventListener('focusout', () => { hover = false; });
  const pick = k => {
    dots.forEach(d => d.classList.toggle('on', d.dataset.k === k));
    items.forEach(li => li.classList.toggle('on', li.dataset.k === k));
  };
  dots.forEach(d => {
    d.addEventListener('click', () => {
      if (moved > 4) return;
      pick(d.dataset.k);
      if (d.dataset.go) document.querySelector(d.dataset.go)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
    d.addEventListener('mouseenter', () => pick(d.dataset.k));
    d.addEventListener('focus', () => pick(d.dataset.k));
  });
  items.forEach(li => li.addEventListener('mouseenter', () => pick(li.dataset.k)));
  new ResizeObserver(place).observe(ring);
  const tick = () => { if (!drag && !hover) angle += vel; place(); raf = requestAnimationFrame(tick); };
  if (reduce) place();
  else whileVisible(ring, () => { if (!raf) raf = requestAnimationFrame(tick); },
                          () => { cancelAnimationFrame(raf); raf = 0; });
}

/* ---------- active nav link ---------- */
const navLinks = $$('.links a');
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    navLinks.forEach(a => {
      const on = a.getAttribute('href') === '#' + en.target.id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['work','experience','skills','education','contact'].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });

/* ---------- copy email ---------- */
const copyBtn = $('#copyEmail');
copyBtn.addEventListener('click', async () => {
  const note = $('#copyNote');
  try { await navigator.clipboard.writeText(copyBtn.dataset.email); note.textContent = 'Copied to clipboard'; }
  catch { note.textContent = 'Select the address above to copy it'; }
  setTimeout(() => { note.textContent = 'Click to copy'; }, 2200);
});

/* ---------- contact form: opens the visitor's email app directly ---------- */
const to = copyBtn.dataset.email;
let topic = 'Full-time role';
$$('#topic .chip').forEach(b => b.addEventListener('click', () => {
  $$('#topic .chip').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  topic = b.textContent;
}));
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const fName = $('#f-name'), fEmail = $('#f-email'), fMsg = $('#f-msg');
  const name = fName.value.trim(), email = fEmail.value.trim(), msg = fMsg.value.trim();
  const out = $('#formOut');
  const bad = [[fName, !name], [fEmail, !email || !fEmail.checkValidity()], [fMsg, !msg]];
  bad.forEach(([el, isBad]) => el.setAttribute('aria-invalid', String(isBad)));
  const first = bad.find(([, isBad]) => isBad);
  if (first) { out.textContent = 'Please add your name, a valid email and a message.'; first[0].focus(); return; }
  const href = `mailto:${to}?subject=${encodeURIComponent(topic + ' from ' + name)}`
    + `&body=${encodeURIComponent(msg + '\n\n' + name + ' (' + email + ')')}`;
  location.href = href;
  out.innerHTML = `Opening your email app… If nothing happened, <a href="${esc(href)}">click here</a> or write to ${esc(to)}.`;
});

/* ---------- Ctrl/⌘ K palette ---------- */
const targets = [
  ['Top', '#top'], ['Where I\'ve worked', '#places'], ['How I build', '#approach'], ['Selected work', '#work'], ['Experience', '#experience'], ['Technical skills', '#skills'],
  ['Education and training', '#education'], ['Contact', '#contact']
];
const pal = $('#palette'), palIn = $('#palInput'), palList = $('#palList');
let sel = 0, shown = targets, lastFocus = null;
const drawPal = () => {
  const q = palIn.value.toLowerCase();
  shown = targets.filter(t => t[0].toLowerCase().includes(q));
  sel = Math.min(sel, Math.max(shown.length - 1, 0));
  palList.innerHTML = shown.map((t, k) =>
    `<li id="pal-opt-${k}" role="option" aria-selected="${k === sel}" data-h="${t[1]}" class="${k === sel ? 'sel' : ''}">${esc(t[0])}</li>`).join('')
    || '<li role="option" aria-disabled="true">No match</li>';
  if (shown.length) palIn.setAttribute('aria-activedescendant', 'pal-opt-' + sel); else palIn.removeAttribute('aria-activedescendant');
};
const openPal = () => { lastFocus = document.activeElement; pal.hidden = false; palIn.value = ''; sel = 0; drawPal(); palIn.focus(); };
const closePal = (restore = true) => { pal.hidden = true; if (restore && lastFocus) lastFocus.focus(); };
const go = h => { closePal(false); const t = h && document.querySelector(h); if (t) { t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } };
$('#openPalette').addEventListener('click', openPal);
palIn.addEventListener('input', () => { sel = 0; drawPal(); });
palList.addEventListener('click', e => { const li = e.target.closest('li[data-h]'); if (li) go(li.dataset.h); });
pal.addEventListener('click', e => { if (e.target === pal) closePal(); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openPal() : closePal(); return; }
  if (pal.hidden) return;
  if (e.key === 'Escape') closePal();
  else if (e.key === 'Tab') { e.preventDefault(); palIn.focus(); } // keep focus inside the dialog
  else if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); drawPal(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); drawPal(); e.preventDefault(); }
  else if (e.key === 'Enter' && shown[sel]) go(shown[sel][1]);
});
}
