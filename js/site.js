(() => {
const cfg = window.SITE || {}, $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const params = new URLSearchParams(location.search);
const store = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch {} } };

/* ---------- Facebook Pixel: loads only with an ID and the visitor's consent ---------- */
const track = (name, data) => { if (window.fbq) fbq('track', name, data) };
function loadPixel() {
  if (window.fbq) return;
  const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
  window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://connect.facebook.net/en_US/fbevents.js' }));
  fbq('init', cfg.metaPixelId); fbq('track', 'PageView');
}
if (cfg.metaPixelId) {
  const choice = store.get('ads-consent');
  if (choice === 'yes') loadPixel();
  else if (!choice) {
    const c = document.createElement('section');
    c.className = 'cookie'; c.setAttribute('aria-label', 'Cookie choice');
    c.innerHTML = '<p>We would like to use Facebook cookies to see which of our adverts are useful. Your answers in the form are not shared with Facebook.</p><div><button class="btn line" type="button">Reject</button><button class="btn" type="button">Accept</button></div>';
    const [no, yes] = $$('button', c);
    no.onclick = () => { store.set('ads-consent', 'no'); c.remove() };
    yes.onclick = () => { store.set('ads-consent', 'yes'); c.remove(); loadPixel() };
    document.body.append(c);
  }
}

/* ---------- Which advert did the visitor come from? ---------- */
const source = {};
['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach(k => {
  let v = params.get(k);
  try { if (v) sessionStorage.setItem(k, v); else v = sessionStorage.getItem(k) } catch {}
  if (v) source[k] = v.slice(0, 300);
});

/* ---------- Enquiry form ---------- */
const STATUS = ['British citizen', 'Irish citizen', 'EU settled status', 'EU pre-settled status', 'Indefinite Leave to Remain', 'Refugee status'];
const MORE = ['EEA family member', 'Family reunion', 'British National (Overseas)', 'Humanitarian protection', 'Ukraine scheme', 'Afghan relocation scheme', 'Stateless person', 'Other leave to remain'];
const ABROAD = 'I live outside the UK', VISA = 'I am in the UK on a student, spouse or work visa';
const SUBJECTS = { business: 'Business and accounting', health: 'Health and social care', computing: 'Computing and digital', construction: 'Construction management', teaching: 'Teaching and training' };
const LEVELS = ['English language', 'Foundation', "Bachelor's degree", "Pre-Master's", "Master's or MBA", 'PhD'];
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e };
const box = $('.enquiry');
const s = { step: 1, status: '', choice: '', name: '', phone: '', email: '', more: false };
const intl = () => s.status === ABROAD || s.status === VISA;
const button = (t, f, c = '') => el('button', { type: 'button', textContent: t, onclick: f, className: c });

function prefill({ route, course }) {
  if (route === 'international') { s.status = ABROAD; if (!LEVELS.includes(s.choice)) s.choice = '' }
  if (route === 'uk' && intl()) { s.status = ''; s.choice = '' }
  if (SUBJECTS[course]) { s.choice = SUBJECTS[course]; if (intl()) s.status = '' }
  s.step = !s.status ? 1 : !s.choice ? 2 : 3;
}
function go(n) { s.step = n; draw(true) }
function draw(focus) {
  if (!box) return;
  const h = el('h3', { tabIndex: -1 }), out = [], add = (...x) => out.push(...x);
  if (s.step < 4) {
    const b = el('div', { className: 'bar' });
    for (let i = 1; i < 4; i++) b.append(el('i', { className: i <= s.step ? 'on' : '' }));
    b.append(el('span', { textContent: `Step ${s.step} of 3` })); add(b);
  }
  add(h);
  const options = (list, current, pick, cls = 'opts two') => {
    const o = el('div', { className: cls });
    list.forEach(v => { const b = button(v, () => pick(v)); b.setAttribute('aria-pressed', v === current); o.append(b) });
    return o;
  };
  if (s.step === 1) {
    h.textContent = 'What is your residency status?';
    add(el('p', { className: 'help', textContent: 'This tells us which courses and funding to talk to you about.' }));
    const pick = v => { const was = intl(); s.status = v; if (was !== intl()) s.choice = ''; go(s.choice ? 3 : 2) };
    add(options(s.more ? STATUS.concat(MORE) : STATUS, s.status, pick));
    if (!s.more) add(button('My status is not listed', () => { s.more = true; draw(); $$('.opts button', box)[STATUS.length].focus() }, 'link'));
    add(options([ABROAD, VISA], s.status, pick, 'opts'));
  } else if (s.step === 2) {
    h.textContent = intl() ? 'What level do you want to study?' : 'Which subject interests you?';
    add(options([...(intl() ? LEVELS : Object.values(SUBJECTS)), 'Not sure yet'], s.choice, v => { s.choice = v; go(3) }));
    add(button('Back', () => go(1), 'link'));
  } else if (s.step === 3) {
    h.textContent = 'Where can we reach you?';
    add(el('p', { className: 'help', textContent: `${s.status}. ${s.choice}.` }));
    const f = el('form', { noValidate: true });
    const field = (id, label, o) => { const i = el('input', { id, name: id, value: s[id], ...o }); f.append(el('label', {}, label, i)); return i };
    const n = field('name', 'Your name', { autocomplete: 'name' });
    const p = field('phone', 'Phone or WhatsApp number', { type: 'tel', autocomplete: 'tel' });
    const m = field('email', 'Email', { type: 'email', autocomplete: 'email' });
    const c = el('input', { type: 'checkbox', id: 'consent' });
    const e = el('p', { className: 'err' }), go3 = el('button', { className: 'btn', textContent: 'Request my free call' });
    e.setAttribute('role', 'alert');
    f.append(el('label', { className: 'tick' }, c, el('span', { textContent: 'Sam & Nabila may contact me by phone, WhatsApp or email about studying in the UK.' })), e, go3);
    f.onsubmit = async x => {
      x.preventDefault();
      s.name = n.value.trim(); s.phone = p.value.trim(); s.email = m.value.trim();
      const bad = (i, t) => { [n, p, m].forEach(k => k.removeAttribute('aria-invalid')); i.setAttribute('aria-invalid', 'true'); e.textContent = t; i.focus() };
      if (!s.name) return bad(n, 'Enter your name.');
      if (s.phone.replace(/\D/g, '').length < 10) return bad(p, 'Enter a phone number with at least 10 digits.');
      if (!/^\S+@\S+\.\S+$/.test(s.email)) return bad(m, 'Enter an email address, like name@example.com.');
      if (!c.checked) return bad(c, 'Tick the box so we are allowed to contact you.');
      if (cfg.formEndpoint) {
        go3.disabled = true; go3.textContent = 'Sending your request';
        try {
          const r = await fetch(cfg.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: s.name, phone: s.phone, email: s.email, status: s.status, interest: s.choice, page: location.pathname, ...source }) });
          if (!r.ok) throw 0;
        } catch { go3.disabled = false; go3.textContent = 'Request my free call'; e.textContent = 'Your request was not sent. Check your connection and try again, or call +44 7824 587338.'; return }
        track('Lead');
      }
      go(4);
    };
    add(f, button('Back', () => go(2), 'link'));
  } else {
    h.textContent = cfg.formEndpoint ? 'We have your request' : 'Your request is ready';
    add(el('p', { className: 'help', textContent: cfg.formEndpoint ? 'An adviser will contact you. If you would rather talk now, call or message us.' : 'On the live site this goes straight to Sam and Nabila. This demo has not sent anything.' }));
    const d = el('dl', { className: 'sum' });
    const rows = [['Name', s.name], ['Phone', s.phone], ['Email', s.email], ['Status', s.status], ['Interest', s.choice]];
    if (!cfg.formEndpoint && (source.utm_campaign || source.utm_source)) rows.push(['Came from', [source.utm_source, source.utm_campaign].filter(Boolean).join(', ')]);
    rows.forEach(([a, b]) => d.append(el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
    add(d, el('div', { className: 'acts' }, el('a', { className: 'btn', href: 'https://wa.me/447824587338', textContent: 'Message on WhatsApp' }), el('a', { className: 'btn line', href: 'tel:+447824587338', textContent: 'Call us' })));
  }
  if (s.step < 4) add(el('p', { className: 'small', textContent: intl() ? 'Universities and UK Visas and Immigration make the final decisions on places and visas.' : 'Funding depends on you and your course. Student Finance England makes the final decision.' }));
  box.replaceChildren(...out);
  if (focus) { h.focus({ preventScroll: true }); if (box.getBoundingClientRect().top < 0) box.scrollIntoView() }
}
prefill({ route: params.get('route'), course: params.get('course') });
draw();
$$('[data-route],[data-course]').forEach(a => a.addEventListener('click', () => { prefill(a.dataset); draw() }));
$$('a[href^="tel:"],a[href*="wa.me"]').forEach(a => a.addEventListener('click', () => track('Contact')));

/* ---------- Ad page: headline and photo follow ?course= or ?route= in the ad link ---------- */
const ADS = {
  construction: ['Your site experience', '& a construction degree', 'construction', 'Go from site work to site manager with an HND or degree in Construction Management. Some courses need no GCSEs or A-Levels.', 'Two people in hard hats and hi-vis vests on a building site'],
  health: ['Your care work', '& a health degree', 'health', 'Study Health and Social Care or Healthcare Practice while you keep working.', 'A nurse taking a patient’s blood pressure'],
  business: ['Your job', '& a business degree', 'business', 'HNC, HND, degree and Master’s courses in business, tourism and accounting.', 'Three colleagues working at laptops in a bright office'],
  computing: ['Your job', '& a digital career', 'computing', 'Study digital technologies, cyber security or data science alongside work.', 'A woman working at two computer screens'],
  teaching: ['Your skills', '& a teaching diploma', 'teaching', 'Take the Diploma in Education and Training and start teaching adults.', 'A teacher talking to a class of adults'],
  international: ['Your future', '& a UK university', 'london', 'We help you choose a course, apply, and prepare your student visa application.', 'A traveller with a backpack looking across the Thames to Tower Bridge']
};
const ad = document.body.classList.contains('ad') && (ADS[params.get('course')] || ADS[params.get('route')]);
if (ad) {
  $('#ad-a').textContent = ad[0]; $('#ad-b').textContent = ad[1]; $('#ad-lead').textContent = ad[3];
  const i = $('#ad-photo'); i.srcset = `images/${ad[2]}-800.webp 800w, images/${ad[2]}-large.webp 2000w`; i.src = `images/${ad[2]}-large.webp`; i.alt = ad[4];
}

/* ---------- Menu ---------- */
const nav = $('.nav'), mb = $('.menu');
if (mb) {
  const menu = o => { nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu' };
  mb.onclick = () => menu(!nav.classList.contains('open'));
  nav.onclick = e => { if (e.target.closest('a')) menu(false) };
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); mb.focus() } });
}

/* ---------- Headline: plays through once, then rests on the last line ---------- */
const swap = $('.swap');
if (swap && !still) {
  ['Your family', 'Your weekends', 'Your future'].forEach(t => { const x = el('span'); x.dataset.text = t; x.setAttribute('aria-hidden', 'true'); swap.append(x) });
  const w = [...swap.children]; w[0].classList.add('now');
  let i = 0; const next = () => { w[i].classList.replace('now', 'out'); w[++i].classList.add('now'); if (i < w.length - 1) setTimeout(next, 2000) };
  setTimeout(next, 3800);
}

/* ---------- University band ---------- */
const belts = $$('.belt ul');
if (belts.length) {
  belts.forEach(u => [...u.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); u.append(c) }));
  const b = $('.unis button');
  b.onclick = () => { b.textContent = $('.unis').classList.toggle('still') ? 'Play' : 'Pause' };
  if (still) b.remove();
}

/* ---------- Course tabs ---------- */
const tabs = $$('.tabs button');
const show = (t, focus) => {
  tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute('aria-controls')); p.hidden = !on; p.classList.toggle('show', on) });
  if (focus) t.focus();
};
tabs.forEach((t, i) => {
  t.onclick = () => show(t);
  t.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true) } };
});

/* ---------- Example week ---------- */
const days = $('.days');
if (days) {
  const W = { day: [1, 2], eve: [0, 3], end: [5, 6] };
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(d => days.append(el('div', { className: 'day' }, d, el('div', {}, el('i', { textContent: 'Class' })))));
  const week = w => { [...days.children].forEach((c, i) => { const on = W[w].includes(i); c.className = 'day' + (on ? ' on' : '') + (w === 'eve' ? ' eve' : ''); $('i', c).setAttribute('aria-hidden', !on) }); $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)) };
  $$('.seg button').forEach(b => b.onclick = () => week(b.dataset.w)); week('day');
}

/* ---------- Scroll moments ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .2 });
$$('.watch').forEach(x => io.observe(x));
const path = $('.path');
if (path && !still) {
  const items = $$('li', path); let tick;
  const paint = () => { tick = 0; const r = path.getBoundingClientRect(), y = innerHeight * .62; const p = Math.min(1, Math.max(0, (y - r.top) / (r.height - 74))); path.style.setProperty('--p', p); items.forEach(l => l.classList.toggle('done', l.getBoundingClientRect().top + 16 < y)) };
  addEventListener('scroll', () => { tick = tick || requestAnimationFrame(paint) }, { passive: true }); paint();
} else if (path) $$('li', path).forEach(l => l.classList.add('done'));
})();
