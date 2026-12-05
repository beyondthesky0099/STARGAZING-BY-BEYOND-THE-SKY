# stargazinghyderabad.in

Booking only site for Beyond The Sky. Plain HTML, CSS and JS with no build step: upload the folder contents as they are.
stargazinghyderabad.com stays the guide and events site; this domain is just for taking bookings.

## How the booking works
4 steps: Session > Date > Details > Confirm, then a thank you screen with a booking reference (for example SH261205-2CRL).
- Calendar shows the Moon phase for every night and marks dark sky nights and meteor shower nights.
- Geminids meteor night only allows 12, 13 and 14 Dec 2026 and hides itself after 14 Dec.
- School program asks for Adityayan, Gaganyaan or Chandrayaan.
- The last button opens WhatsApp to +91 99632 81287 with every booking detail and the reference filled in. The visitor just presses send. Nothing is emailed or stored anywhere else.
- Link straight to a session: `https://stargazinghyderabad.in/?session=school` (ids: geminids, private, school, event, sun, other).

## Sky features
- **Cloud forecast**: the next 7 days on the calendar get a dot (green clear, amber partly cloudy, grey cloudy) for 7 to 11 PM over Hyderabad, from Open-Meteo (free, no key). Picking a date shows the cloud percentage and rain chance.
- **Night details**: picking any date shows sunset, when it gets dark, moonrise or moonset, and which planets are up and until when. Computed in the browser with astronomy-engine (`js/astronomy.min.js`, MIT licence, Don Cross), the same library beyondthesky.in uses.
- **Coming up in the sky**: cards for the next meteor showers, eclipses, planet nights and supermoons, each with a "Book this night" button that picks the session and date and adds the event to the WhatsApp message. The events come from the beyondthesky.in Sky Almanac engine and live in `data/sky-events.json` (2026 to 2028).

### Updating the events (once a year)
`tools/gen-events.mjs` runs the almanac engine from the beyondthesky_new repo:
```
npm i esbuild astronomy-engine
npx esbuild tools/gen-events.mjs --bundle --platform=node --format=esm --alias:@=<path to beyondthesky_new>/horizons-export/apps/web/src --loader:.jsx=jsx --outfile=gen.bundle.mjs
node gen.bundle.mjs 2027 2029 data/sky-events.json
```

## Files
- `index.html`: the booking page
- `css/style.css`: all styles (brand kit colours and fonts)
- `js/sky.js`: forecast, night details and events loader.
- `js/booking.js`: the wizard. **The WhatsApp number and the session list are at the top (`CONFIG` and `SESSIONS`).** Add a future event by copying the Geminids entry and changing `until` and `dates`.
- `404.html`, `robots.txt`, `sitemap.xml`, `.htaccess` (Hostinger: HTTPS and non www redirect), `CNAME` (only for GitHub Pages)

## Before going live
1. Send one test booking from your phone and check the message arrives on the club WhatsApp.
2. Check the promises you will be held to: "Cloudy night? We move your session" and "Reply within a day".

## Deploy on Hostinger
1. hPanel > Websites > Add website > choose stargazinghyderabad.in (or add it as an addon domain on your plan).
2. File Manager > public_html of that domain > upload everything in this folder (including the hidden `.htaccess`).
3. hPanel > SSL > install the free SSL for the domain.
4. Google Search Console: add the domain and submit `https://stargazinghyderabad.in/sitemap.xml`.
5. Point the "Book" buttons on beyondthesky.in and stargazinghyderabad.com to `https://stargazinghyderabad.in/`.
