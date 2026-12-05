/* stargazinghyderabad.com : sky helpers for the booking calendar.
   - Sky events come from data/sky-events.json, made with the Sky Almanac engine of beyondthesky.in
     (tools/gen-events.mjs). Re-run that once a year.
   - Moonrise, moonset and planets are computed in the browser with astronomy-engine (MIT, Don Cross),
     the same library and method beyondthesky.in uses for "Tonight's sky".
   - Cloud forecast: Open-Meteo (free, no key), for 7 PM to 11 PM over Hyderabad. */
(function () {
  const SITE = { lat: 17.385, lon: 78.4867, height: 540 };
  const IST = 330 * 60000;
  const LINK = 'https://beyondthesky.in';

  const parse = (s) => s.split('-').map(Number);
  const istAt = (s, hh, mm = 0) => { const [y, m, d] = parse(s); return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST); };
  const fmt = (d) => {
    const x = new Date(d.getTime() + IST);
    let h = x.getUTCHours(); const m = x.getUTCMinutes();
    const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, '0')} ${ap}`;
  };
  const round5 = (d) => new Date(Math.round(d.getTime() / 300000) * 300000);

  /* ---------- sky events (beyondthesky.in almanac) ---------- */
  let eventsP = null;
  function loadEvents() {
    if (!eventsP) {
      eventsP = fetch('/data/sky-events.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []);
    }
    return eventsP;
  }

  /* ---------- cloud forecast ---------- */
  let wxP = null;
  function loadForecast() {
    if (!wxP) {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${SITE.lat}&longitude=${SITE.lon}&hourly=cloud_cover,precipitation_probability&timezone=Asia%2FKolkata&forecast_days=8`;
      wxP = fetch(url)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!j || !j.hourly) return {};
          const out = {};
          const { time, cloud_cover: cc, precipitation_probability: pp } = j.hourly;
          time.forEach((t, i) => {
            const day = t.slice(0, 10), hr = +t.slice(11, 13);
            if (hr < 19 || hr > 23) return; // the evening hours people book
            const o = (out[day] = out[day] || { c: 0, n: 0, rain: 0 });
            o.c += cc[i]; o.n++; o.rain = Math.max(o.rain, pp ? pp[i] || 0 : 0);
          });
          Object.keys(out).forEach((k) => {
            const o = out[k]; const c = Math.round(o.c / o.n);
            out[k] = {
              cloud: c, rain: o.rain,
              kind: c < 30 ? 'clear' : c < 70 ? 'partly' : 'cloudy',
              label: c < 30 ? 'Clear' : c < 70 ? 'Partly cloudy' : 'Cloudy',
            };
          });
          return out;
        })
        .catch(() => ({}));
    }
    return wxP;
  }

  /* ---------- astronomy-engine, loaded only when needed ---------- */
  let astroP = null;
  function loadAstro() {
    if (window.Astronomy) return Promise.resolve(window.Astronomy);
    if (!astroP) {
      astroP = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = '/js/astronomy.min.js'; s.async = true;
        s.onload = () => res(window.Astronomy); s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    return astroP;
  }

  /* ---------- the sky on one night, 6 PM to 6 AM IST ---------- */
  const PLANETS = ['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury'];
  function night(A, dateStr) {
    const obs = new A.Observer(SITE.lat, SITE.lon, SITE.height);
    const start = istAt(dateStr, 17), end = istAt(dateStr, 30); // 5 PM to 6 AM
    const alt = (body, when) => { const eq = A.Equator(body, when, obs, true, true); return A.Horizon(when, obs, eq.ra, eq.dec, 'normal').altitude; };

    const sunset = A.SearchRiseSet(A.Body.Sun, obs, -1, start, 1);
    const dusk = A.SearchAltitude(A.Body.Sun, obs, -1, start, 1, -12); // astronomical-ish dark
    const dawn = A.SearchAltitude(A.Body.Sun, obs, +1, dusk ? dusk.date : start, 1, -12);
    const darkFrom = dusk ? dusk.date : istAt(dateStr, 19, 15);
    const darkTo = dawn ? dawn.date : istAt(dateStr, 29, 15);

    // Moon
    const mRise = A.SearchRiseSet(A.Body.Moon, obs, +1, start, 0.55);
    const mSet = A.SearchRiseSet(A.Body.Moon, obs, -1, start, 0.55);
    const lit = Math.round(A.Illumination(A.Body.Moon, istAt(dateStr, 21)).phase_fraction * 100);
    const moonUpAtDusk = alt(A.Body.Moon, darkFrom) > 0;
    let moon;
    if (lit < 4) moon = 'No Moon tonight, the darkest kind of sky.';
    else if (moonUpAtDusk) moon = mSet && mSet.date < end ? `Moon (${lit}% lit) is up at dusk and sets at ${fmt(round5(mSet.date))}.` : `Moon (${lit}% lit) is up all night.`;
    else moon = mRise && mRise.date < end ? `Moon (${lit}% lit) rises at ${fmt(round5(mRise.date))}. Dark sky before that.` : 'The Moon stays down all night.';

    // Planets: sample every 10 minutes through the dark hours, 8° above the horizon counts as "up"
    const step = 10 * 60000, LOW = 8;
    const planets = [];
    PLANETS.forEach((name) => {
      const body = A.Body[name];
      let first = null, last = null, max = -90;
      for (let t = darkFrom.getTime() - 40 * 60000; t <= darkTo.getTime(); t += step) {
        const when = new Date(t), a = alt(body, when);
        if (a > LOW) { if (!first) first = when; last = when; }
        if (a > max) max = a;
      }
      if (!first || max < 12) return;
      const mag = A.Illumination(body, first).mag;
      const atDusk = first.getTime() <= darkFrom.getTime() - 20 * 60000 + step;
      const allNight = last.getTime() >= darkTo.getTime() - step;
      let txt;
      if (atDusk && allNight) txt = 'up all night';
      else if (atDusk) txt = `up until ${fmt(round5(last))}`;
      else if (allNight) txt = `rises around ${fmt(round5(first))}, up until dawn`;
      else txt = `up from ${fmt(round5(first))} to ${fmt(round5(last))}`;
      // only show pre-dawn planets if they appear before 1 AM; nobody books a 4 AM session
      if (!atDusk && first > istAt(dateStr, 25)) return;
      planets.push({ name, txt, mag });
    });
    planets.sort((a, b) => a.mag - b.mag);
    return {
      sunset: sunset ? fmt(round5(sunset.date)) : null,
      dark: fmt(round5(darkFrom)),
      moon,
      planets,
    };
  }

  function describe(dateStr) {
    return loadAstro().then((A) => night(A, dateStr));
  }

  window.Sky = { loadEvents, loadForecast, describe, preload: loadAstro, LINK };
})();
