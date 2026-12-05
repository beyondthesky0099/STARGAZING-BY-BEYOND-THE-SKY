/* stargazinghyderabad.in : booking wizard.
   Edit CONFIG to change the WhatsApp number, the inbox or the sessions on offer. */
const CONFIG = {
  whatsapp: '919963281287',               // country code + number, no "+" or spaces
  inbox: 'beyondthesky0099@gmail.com',    // requests are emailed here through FormSubmit
  phoneLabel: '+91 99632 81287',
  daysAhead: 150,                         // how far ahead people can book
  minDaysAhead: 1,                        // 1 = no same day bookings
};

// Sessions. "until" hides a session after that date. "dates" limits it to fixed nights.
const SESSIONS = [
  { id: 'geminids', ico: '☄️', name: 'Geminids meteor night', text: 'Watch the year\'s best meteor shower from our dark sky site, with telescopes between meteors.', dur: '10 PM to late night', hot: 'Limited', until: '2026-12-14', dates: ['2026-12-12', '2026-12-13', '2026-12-14'], where: 'Dark sky site near Bhongir', times: ['10:00 PM', '11:00 PM', 'Midnight'] },
  { id: 'private', ico: '🔭', name: 'Private stargazing night', text: 'For families, friends, couples and birthdays. Moon, planets and star clusters through our telescopes.', dur: 'About 2 hours', times: ['6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '9:00 PM', '10:00 PM'] },
  { id: 'school', ico: '🏫', name: 'School program', text: 'Adityayan, Gaganyaan or Chandrayaan, planned for each standard. Up to 200 students.', dur: 'Half day to overnight', programs: true, times: ['9:00 AM', '10:00 AM', '2:00 PM', '3:00 PM', '6:30 PM', '7:00 PM'], peopleNote: 'Total students and staff. We bring more telescopes and members for bigger groups.' },
  { id: 'event', ico: '✨', name: 'Community or corporate event', text: 'Gated communities, team outings, resorts and functions. Several telescopes for a crowd.', dur: '2 to 4 hours', times: ['6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '9:00 PM'], peopleNote: 'A rough guest count is fine.' },
  { id: 'sun', ico: '☀️', name: 'Safe Sun viewing', text: 'Sunspots through solar filtered telescopes, with a short talk and Q&A. Daytime.', dur: 'About 1.5 hours', times: ['9:00 AM', '10:00 AM', '11:00 AM', '3:00 PM', '4:00 PM'] },
  { id: 'other', ico: '💬', name: 'Something else', text: 'Workshop, astrophotography night, or an idea of your own. Tell us about it.', dur: 'We plan it with you', times: ['Morning', 'Afternoon', 'Evening', 'Night'] },
];

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const nice = (s) => { const d = parseISO(s); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Moon at 8 PM IST on a date: age in days, lit fraction, waxing or waning
const SYNODIC = 29.530588853;
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);
function moon(dateStr) {
  const d = parseISO(dateStr);
  const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 14, 30); // 20:00 IST
  let age = ((t - NEW_MOON_REF) / 864e5) % SYNODIC;
  if (age < 0) age += SYNODIC;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  const waxing = age < SYNODIC / 2;
  let name;
  if (age < 1.5 || age > SYNODIC - 1.5) name = 'New Moon';
  else if (age < 6.4) name = 'Waxing crescent';
  else if (age < 8.4) name = 'First quarter';
  else if (age < 13.8) name = 'Waxing gibbous';
  else if (age < 15.8) name = 'Full Moon';
  else if (age < 21.1) name = 'Waning gibbous';
  else if (age < 23.1) name = 'Last quarter';
  else name = 'Waning crescent';
  return { age, lit, waxing, name };
}
function moonAdvice(m) {
  const pct = Math.round(m.lit * 100);
  if (m.lit < 0.25) return `${m.name}, ${pct}% lit. A dark night: best for galaxies, nebulae and the Milky Way.`;
  if (m.waxing && m.lit < 0.65) return `${m.name}, ${pct}% lit. Great Moon craters in the evening, darker sky after the Moon sets.`;
  if (!m.waxing && m.lit < 0.65) return `${m.name}, ${pct}% lit. The Moon rises late, so the evening sky stays dark.`;
  return `${m.name}, ${pct}% lit. A bright Moon night: best for Moon craters and planets.`;
}

/* ---------- state ---------- */
const form = $('#book');
const state = { step: 1, session: null, program: '', date: '', time: '', flexible: false };
const today = new Date(); today.setHours(0, 0, 0, 0);
const minDate = new Date(today); minDate.setDate(minDate.getDate() + CONFIG.minDaysAhead);
const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + CONFIG.daysAhead);
let calMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1);

const activeSessions = SESSIONS.filter((s) => !s.until || parseISO(s.until) >= today);
const eventDates = new Set(activeSessions.filter((s) => s.dates).flatMap((s) => s.dates));

/* ---------- step 1: sessions ---------- */
$('#sessions').innerHTML = activeSessions.map((s) => `
  <label class="choice${s.hot ? ' hot' : ''}">
    <input type="radio" name="session" value="${s.id}" />
    <span class="box">
      ${s.hot ? `<span class="badge">${esc(s.hot)}</span>` : ''}
      <span class="ico" aria-hidden="true">${s.ico}</span>
      <b>${esc(s.name)}</b>
      <small>${esc(s.text)}</small>
      <span class="dur">${esc(s.dur)}</span>
    </span>
  </label>`).join('');
if (activeSessions.some((s) => s.id === 'geminids')) $('#event-banner').hidden = false;

function setSession(id) {
  const s = activeSessions.find((x) => x.id === id);
  if (!s) return;
  state.session = s;
  const r = form.querySelector(`input[name="session"][value="${id}"]`);
  if (r) r.checked = true;
  $('#school-programs').hidden = !s.programs;
  if (!s.programs) { state.program = ''; $$('input[name="program"]').forEach((p) => (p.checked = false)); }
  // times
  $('#f-time').innerHTML = s.times.map((t) => `<option>${t}</option>`).join('') + '<option>Flexible</option>';
  // fixed dates (events): drop a date that no longer fits, jump calendar to the event
  if (s.dates) {
    if (!s.dates.includes(state.date)) state.date = '';
    const first = parseISO(s.dates[0]);
    calMonth = new Date(first.getFullYear(), first.getMonth(), 1);
  }
  $('#f-flex').closest('.check').hidden = !!s.dates;
  if (s.dates) { $('#f-flex').checked = false; state.flexible = false; }
  // venue default
  if (s.where) {
    const w = form.querySelector(`input[name="where"][value="${s.where}"]`);
    if (w) w.checked = true;
  }
  // group size default
  const ppl = $('#f-people');
  if (s.id === 'school' && +ppl.value < 30) ppl.value = 80;
  if (s.id === 'event' && +ppl.value < 15) ppl.value = 30;
  $('#people-note').textContent = s.peopleNote || '';
  renderCal();
  updateSummary();
}
form.addEventListener('change', (e) => {
  if (e.target.name === 'session') setSession(e.target.value);
  if (e.target.name === 'program') state.program = e.target.value;
  if (e.target.id === 'f-flex') { state.flexible = e.target.checked; }
  if (e.target.name === 'where') toggleArea();
  updateSummary();
});
form.addEventListener('input', updateSummary);

/* ---------- step 2: calendar ---------- */
function allowed(dStr) {
  const d = parseISO(dStr);
  if (d < minDate || d > maxDate) return false;
  if (state.session && state.session.dates) return state.session.dates.includes(dStr);
  return true;
}
function renderCal() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#cal-title').textContent = `${MONTHS[m]} ${y}`;
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  let html = '';
  for (let i = 0; i < first; i++) html += '<button type="button" class="day blank" tabindex="-1" aria-hidden="true"></button>';
  for (let d = 1; d <= days; d++) {
    const s = `${y}-${pad(m + 1)}-${pad(d)}`;
    const mo = moon(s);
    const lit = Math.round(mo.lit * 100);
    // lit side: right while waxing, left while waning
    const bg = mo.waxing
      ? `linear-gradient(to right, #2a2f3c ${100 - lit}%, #e8e4d6 ${100 - lit}%)`
      : `linear-gradient(to right, #e8e4d6 ${lit}%, #2a2f3c ${lit}%)`;
    const cls = ['day'];
    if (mo.lit < 0.25) cls.push('dark');
    if (eventDates.has(s)) cls.push('ev');
    if (s === iso(today)) cls.push('today');
    if (s === state.date) cls.push('sel');
    const ok = allowed(s);
    html += `<button type="button" class="${cls.join(' ')}" data-date="${s}" ${ok ? '' : 'disabled'} aria-label="${nice(s)}, ${mo.name}${eventDates.has(s) ? ', meteor shower night' : ''}" aria-pressed="${s === state.date}">${d}<i class="m" style="background:${bg}"></i></button>`;
  }
  $('#cal-grid').innerHTML = html;
  const prev = new Date(y, m, 0), next = new Date(y, m + 1, 1);
  $('[data-cal="-1"]').disabled = prev < new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  $('[data-cal="1"]').disabled = next > maxDate;
}
$('#cal-grid').addEventListener('click', (e) => {
  const b = e.target.closest('.day[data-date]');
  if (!b || b.disabled) return;
  state.date = b.dataset.date;
  const mo = moon(state.date);
  let info = `<b>${nice(state.date)}</b>: ${moonAdvice(mo)}`;
  if (eventDates.has(state.date)) info += ' Geminids meteor shower night.';
  $('#day-info').innerHTML = info;
  renderCal();
  updateSummary();
});
$$('.cal-nav').forEach((b) => b.addEventListener('click', () => {
  calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + Number(b.dataset.cal), 1);
  renderCal();
}));

/* ---------- step 3: group ---------- */
$$('[data-step-by]').forEach((b) => b.addEventListener('click', () => {
  const inp = $('#f-people');
  const big = +inp.value >= 50 ? 10 : 1;
  inp.value = Math.max(1, Math.min(2000, (+inp.value || 0) + Number(b.dataset.stepBy) * big));
  updateSummary();
}));
function toggleArea() {
  const w = form.querySelector('input[name="where"]:checked');
  $('#area-field').hidden = !w || !w.value.startsWith('At our venue');
}
toggleArea();

/* ---------- summary + review ---------- */
function data() {
  const f = new FormData(form);
  return {
    session: state.session ? state.session.name : '',
    program: state.program,
    date: state.flexible ? `Flexible${state.date ? ` (around ${nice(state.date)})` : ''}` : (state.date ? nice(state.date) : ''),
    time: f.get('time') || '',
    people: f.get('people') || '',
    where: f.get('where') || '',
    area: (f.get('area') || '').trim(),
    occasion: f.get('occasion') || '',
    language: f.get('language') || '',
    name: (f.get('name') || '').trim(),
    phone: (f.get('phone') || '').trim(),
    email: (f.get('email') || '').trim(),
    notes: (f.get('notes') || '').trim(),
  };
}
function updateSummary() {
  const d = data();
  const set = (k, v) => { const el = $(`[data-sum="${k}"]`); el.textContent = v || 'Not chosen'; el.classList.toggle('empty', !v); };
  set('session', d.session ? d.session + (d.program ? `: ${d.program.split(' (')[0]}` : '') : '');
  set('date', d.date ? `${d.date}${d.time && d.time !== 'Flexible' ? `, ${d.time}` : ''}` : '');
  set('group', state.step >= 3 && d.people ? `${d.people} ${+d.people === 1 ? 'person' : 'people'}` : '');
  set('where', state.step >= 3 ? (d.where.startsWith('At our venue') ? (d.area || 'Your venue') : d.where) : '');
}
function renderReview() {
  const d = data();
  const rows = [
    ['Session', d.session + (d.program ? `, ${d.program}` : '')],
    ['Date', `${d.date}${d.time ? `, ${d.time}` : ''}`],
    ['Group', `${d.people} people`],
    ['Where', d.where + (d.area && d.where.startsWith('At our venue') ? `, ${d.area}` : '')],
    d.occasion && ['Occasion', d.occasion],
    ['Talk in', d.language],
  ].filter(Boolean);
  $('#review').innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <p>No payment now. We confirm the plan and price with you first.</p>`;
}

/* ---------- validation + navigation ---------- */
function err(step, msg) { $(`[data-err="${step}"]`).textContent = msg || ''; return !msg; }
function validate(step) {
  if (step === 1) {
    if (!state.session) return err(1, 'Choose a session to continue.');
    if (state.session.programs && !state.program) return err(1, 'Pick one of the school programs, or choose "Not sure".');
    return err(1);
  }
  if (step === 2) {
    if (!state.date && !state.flexible) return err(2, 'Pick a date, or tick "My date is flexible".');
    if (state.date && !allowed(state.date)) { state.date = ''; return err(2, 'That date is not available for this session. Please pick another.'); }
    return err(2);
  }
  if (step === 3) {
    const n = +$('#f-people').value;
    if (!n || n < 1) return err(3, 'Add how many people are coming.');
    const w = form.querySelector('input[name="where"]:checked');
    if (w && w.value.startsWith('At our venue') && !$('#f-area').value.trim()) { $('#f-area').classList.add('bad'); return err(3, 'Add the area or address of your venue so we can plan travel.'); }
    $('#f-area').classList.remove('bad');
    return err(3);
  }
  if (step === 4) {
    const name = $('#f-name'), phone = $('#f-phone'), email = $('#f-email');
    [name, phone, email].forEach((x) => x.classList.remove('bad'));
    if (!name.value.trim()) { name.classList.add('bad'); name.focus(); return err(4, 'Add your name.'); }
    if (phone.value.replace(/\D/g, '').length < 10) { phone.classList.add('bad'); phone.focus(); return err(4, 'Add a phone number we can call or WhatsApp (10 digits or more).'); }
    if (email.value.trim() && !/^\S+@\S+\.\S+$/.test(email.value.trim())) { email.classList.add('bad'); email.focus(); return err(4, 'That email does not look right. Fix it or leave it empty.'); }
    return err(4);
  }
  return true;
}
function go(step) {
  state.step = step;
  $$('.step').forEach((s) => s.classList.toggle('on', +s.dataset.step === step));
  $$('.progress li').forEach((li) => {
    const n = +li.dataset.go;
    li.classList.toggle('on', n === step);
    li.classList.toggle('done', n < step && step <= 4);
  });
  $('#back').hidden = step === 1 || step === 5;
  $('#next').textContent = step === 4 ? 'Request booking' : 'Continue';
  $('#nav').hidden = step === 5;
  if (step === 2) renderCal();
  if (step === 4) renderReview();
  updateSummary();
  const panel = $('.panel');
  if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  try { history.replaceState(null, '', step > 1 && step < 5 ? `#step-${step}` : location.pathname + location.search); } catch {}
}
$('#next').addEventListener('click', () => {
  if (!validate(state.step)) return;
  if (state.step < 4) go(state.step + 1);
  else submit();
});
$('#back').addEventListener('click', () => go(Math.max(1, state.step - 1)));
$$('.progress li').forEach((li) => li.addEventListener('click', () => { const n = +li.dataset.go; if (n < state.step && state.step <= 4) go(n); }));
form.addEventListener('submit', (e) => { e.preventDefault(); $('#next').click(); });
// Enter on text inputs moves forward instead of submitting the whole form
form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#next').click(); } });

/* ---------- submit ---------- */
function makeRef() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 4; i++) r += a[Math.floor(Math.random() * a.length)];
  const d = new Date();
  return `SH${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${r}`;
}
async function submit() {
  if (form._gotcha.value) return; // bot
  const d = data();
  const ref = makeRef();
  const text = [
    `Booking request ${ref}`,
    `Session: ${d.session}${d.program ? `, ${d.program}` : ''}`,
    `Date: ${d.date}${d.time ? `, ${d.time}` : ''}`,
    `Group: ${d.people} people`,
    `Where: ${d.where}${d.area ? `, ${d.area}` : ''}`,
    d.occasion && `Occasion: ${d.occasion}`,
    `Talk in: ${d.language}`,
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    d.email && `Email: ${d.email}`,
    d.notes && `Notes: ${d.notes}`,
  ].filter(Boolean).join('\n');

  const btn = $('#next');
  btn.disabled = true; btn.textContent = 'Sending…';
  let sent = false;
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${CONFIG.inbox}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        reference: ref, ...d,
        _subject: `Booking ${ref}: ${d.session}, ${d.name} (stargazinghyderabad.in)`,
        _template: 'table', _captcha: 'false', ...(d.email ? { _replyto: d.email } : {}),
      }),
    });
    sent = res.ok;
  } catch { sent = false; }
  btn.disabled = false; btn.textContent = 'Request booking';

  const first = esc(d.name.split(' ')[0]);
  $('#done-ref').textContent = ref;
  $('#done-wa').href = waLink(text);
  if (sent) {
    $('#done-title').textContent = `Thank you, ${d.name.split(' ')[0]}!`;
    $('#done-text').innerHTML = `Your request is in. We will call or WhatsApp you on <b>${esc(d.phone)}</b> to confirm the plan and price. Keep your reference handy.`;
  } else {
    $('#done-title').textContent = 'One more tap';
    $('#done-text').innerHTML = `${first}, we could not send the form just now. Tap the WhatsApp button below and your booking details go to us ready to send, or call ${CONFIG.phoneLabel}.`;
    $('#done-wa').textContent = 'Send booking on WhatsApp';
  }
  try { localStorage.setItem('sgh-last', JSON.stringify({ name: d.name, phone: d.phone, email: d.email })); } catch {}
  if (window.gtag) window.gtag('event', 'generate_lead', { session_type: d.session });
  go(5);
  $('.step.done').focus();
}
$('#again').addEventListener('click', () => {
  const keep = { name: $('#f-name').value, phone: $('#f-phone').value, email: $('#f-email').value };
  form.reset();
  Object.assign(state, { session: null, program: '', date: '', flexible: false });
  Object.entries(keep).forEach(([k, v]) => (form.elements[k].value = v));
  $('#school-programs').hidden = true;
  $('#day-info').textContent = 'Tap a date to see the Moon that night.';
  toggleArea();
  go(1);
});

/* ---------- start ---------- */
// remember returning visitors' contact details
try { const last = JSON.parse(localStorage.getItem('sgh-last') || 'null'); if (last) ['name', 'phone', 'email'].forEach((k) => { if (last[k]) form.elements[k].value = last[k]; }); } catch {}
// preselect from a link: stargazinghyderabad.in/?session=school
const q = new URLSearchParams(location.search).get('session');
if (q) setSession(q);
else $('#f-time').innerHTML = '<option>Flexible</option>';
renderCal();
updateSummary();

// WhatsApp links
$$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });

// Red night mode
const rt = $('.redtoggle');
try { if (localStorage.getItem('red') === '1') { document.documentElement.classList.add('red'); rt.setAttribute('aria-pressed', 'true'); } } catch {}
rt.addEventListener('click', () => {
  const on = document.documentElement.classList.toggle('red');
  rt.setAttribute('aria-pressed', String(on));
  try { localStorage.setItem('red', on ? '1' : '0'); } catch {}
});
$('#year').textContent = new Date().getFullYear();
