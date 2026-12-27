# Key Club Scrapbook

The website of the Barbara Goleman Sr. High School Key Club. It looks like a paper scrapbook, and officers edit it in the browser with no code.

- **Website:** https://coco08161.github.io/key-club-scrapbook/
- **Editor:** https://coco08161.github.io/key-club-scrapbook/admin.html

- **First time setting it up?** Read `SETUP.md`.
- **Editing the website?** Read `EDITOR-GUIDE.md`.
- **Changing colors, fonts or layout?** Read `DESIGN.md`.

## How it works

The website is plain HTML, CSS and JavaScript. There is nothing to build or install. Text, events, dates, officers, pages and photos live in a free Supabase project (a database, sign-in and photo storage). This copy is already connected to the club's project. The starting text and pictures are samples until officers replace them.

| File | What it does |
| --- | --- |
| `index.html`, `about.html`, `events.html`, `calendar.html`, `officers.html` | The public pages |
| `page.html` | Shows any extra page that editors add |
| `admin.html` | The editor (sign-in needed) |
| `js/config.js` | Your Supabase address and public key |
| `js/site.js` | Loads content, draws the header and footer |
| `js/pages.js` | Draws each public page |
| `js/fields.js` | The list of fields in every editor form |
| `js/admin.js` | The editor itself |
| `js/sample.js` | Starter content, also the backup wording if a field is missing |
| `supabase/setup.sql` | Creates the database, the permission rules and the photo storage |

## Who can do what

| | Visitor | Editor | Administrator |
| --- | --- | --- | --- |
| See published content | yes | yes | yes |
| Change text, events, dates, officers, pages, photos | no | yes | yes |
| Undo changes | no | yes | yes |
| Invite and remove people, change roles, back up | no | no | yes |

The database checks these rules on every request (row level security), so changing the page in a browser cannot get around them. Anyone can create an account, but an account with no invite cannot change or see anything extra.

## Credits

Fonts: Covered By Your Grace, Nanum Pen Script, Alfa Slab One, Atkinson Hyperlegible Next and Libre Caslon Text, from Google Fonts. The artwork was made for this site. The official Key Club logo is not included: get it from Key Club International and follow its brand rules if you want to add it.
