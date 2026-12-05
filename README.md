# stargazinghyderabad.in

Booking only site for Beyond The Sky. Plain HTML, CSS and JS with no build step: upload the folder contents as they are.
stargazinghyderabad.com stays the guide and events site; this domain is just for taking bookings.

## How the booking works
4 steps: Session > Date > Details > Confirm, then a thank you screen with a booking reference (for example SH261205-2CRL).
- Calendar shows the Moon phase for every night and marks dark sky nights and meteor shower nights.
- Geminids meteor night only allows 12, 13 and 14 Dec 2026 and hides itself after 14 Dec.
- School program asks for Adityayan, Gaganyaan or Chandrayaan.
- Requests are emailed to beyondthesky0099@gmail.com through FormSubmit. If sending fails, the visitor gets a WhatsApp button with all the details filled in.
- Link straight to a session: `https://stargazinghyderabad.in/?session=school` (ids: geminids, private, school, event, sun, other).

## Files
- `index.html`: the booking page
- `css/style.css`: all styles (brand kit colours and fonts)
- `js/booking.js`: the wizard. **Phone, inbox and the session list are at the top (`CONFIG` and `SESSIONS`).** Add a future event by copying the Geminids entry and changing `until` and `dates`.
- `404.html`, `robots.txt`, `sitemap.xml`, `.htaccess` (Hostinger: HTTPS and non www redirect), `CNAME` (only for GitHub Pages)

## Before going live
1. Activate FormSubmit: send one test booking. FormSubmit emails an activation link to beyondthesky0099@gmail.com. Click it once; every request after that arrives as an email.
2. Check the promises you will be held to: "Cloudy night? We move your session" and "Reply within a day".

## Deploy on Hostinger
1. hPanel > Websites > Add website > choose stargazinghyderabad.in (or add it as an addon domain on your plan).
2. File Manager > public_html of that domain > upload everything in this folder (including the hidden `.htaccess`).
3. hPanel > SSL > install the free SSL for the domain.
4. Google Search Console: add the domain and submit `https://stargazinghyderabad.in/sitemap.xml`.
5. Point the "Book" buttons on beyondthesky.in and stargazinghyderabad.com to `https://stargazinghyderabad.in/`.
