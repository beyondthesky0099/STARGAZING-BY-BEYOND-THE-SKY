// Builds data/sky-events.json for stargazinghyderabad.com from beyondthesky.in's Sky Almanac engine.
import { computeAlmanac } from '@/lib/almanacEngine.jsx';
import { writeFileSync } from 'node:fs';
const IST = 330 * 60000;
const ymd = (d) => new Date(d.getTime() + IST).toISOString().slice(0, 10);
// the evening a night belongs to (an event before 6 AM belongs to the evening before)
const nightOf = (d) => { const x = new Date(d.getTime() + IST); if (x.getUTCHours() < 6) x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const [from, to] = process.argv.slice(2).map(Number);
const out = [];
for (let y = from; y <= to; y++) {
  for (const e of computeAlmanac(y)) {
    if (e.minor || e.vis === 'no') continue;
    if (/Neptune|Uranus/.test(e.title) || /Penumbral/.test(e.title)) continue;
    if (e.kind === 'elongation' && /morning/.test(e.title)) continue; // pre-dawn, not bookable evenings
    const keep = e.cat === 'meteor' || e.cat === 'eclipse'
      || (e.cat === 'planet' && ['opposition', 'conjunction', 'elongation'].includes(e.kind))
      || (e.cat === 'moon' && e.kind === 'full' && /Supermoon|Blue Moon/.test(e.title));
    if (!keep) continue;
    // meteor showers: use the almanac's own "Best on the night of Mon D" evening
    let night = e.cat === 'eclipse' && e.kind.startsWith('solar') ? ymd(e.date) : nightOf(e.date);
    const m = (e.when || '').match(/Best on the night of (\w{3}) (\d+)/);
    if (m) { const mi = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m[1]); night = `${y}-${String(mi + 1).padStart(2, '0')}-${String(m[2]).padStart(2, '0')}`; }
    const day = e.cat === 'eclipse' && e.kind.startsWith('solar');
    let title = e.title;
    if (day && e.vis === 'partial') title = 'Partial solar eclipse from Hyderabad';
    out.push({ id: e.key, cat: e.cat, kind: e.kind, title, date: e.date.toISOString(), night, vis: e.vis, day, note: (e.when || '').split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.') });
  }
}
writeFileSync(process.argv[4], JSON.stringify(out));
console.log(out.length, 'events');
for (const e of out) console.log(e.night, e.cat, e.vis, e.title, '|', e.note.slice(0, 90));
