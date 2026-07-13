# Abrhot Library — Website & Library Management System

A front-end prototype for **Abrhot Library**, a community library in Addis Ababa, Ethiopia.
Built with plain **HTML, CSS, and JavaScript** — no frameworks, no build step. Open
`index.html` in a browser (or serve the folder) and it works.

## What's included

A single-page app (hash-based routing) with four real actors:

| Actor | Can do |
|---|---|
| **Guest** (not logged in) | Browse/search the catalog, view book details, read About/Contact, register |
| **Member** | Reserve books, view active loans & due dates, cancel reservations, see borrowing history, pay outstanding fines, request renewals, edit profile |
| **Librarian** | Issue books to members, process returns (auto-calculates late fines), manage the catalog (add/edit/delete titles), work the reservation queue, see the overdue list |
| **Admin** | Everything a librarian can do, plus manage member/staff accounts (change roles, suspend/delete), view circulation & fines reports |

Other library functionality: live search & filtering, category browsing, availability
badges, borrowing limits (max 3 books/member), a 14-day loan period with a
5 ETB/day late fee (both configurable in `js/data.js`), events/news section, and a
fully responsive layout down to mobile.

## Demo accounts

```
Admin      admin@abrhot.et      admin123
Librarian  librarian@abrhot.et  lib123
Member     member@abrhot.et     member123
```
You can also register a brand-new member account from the Login/Register page.

## Project structure

```
abrhot-library/
├── index.html        # all views live in this one shell (home, catalog, auth, dashboard, about, contact)
├── css/style.css      # design system + layout (manuscript-illumination inspired palette)
├── js/data.js         # mock "database" — books, users, loans, reservations, events
└── js/app.js          # router, auth, catalog, modal, and all three dashboards
```

## Important: this is a front-end-only prototype

All data lives in memory inside `js/data.js`/`js/app.js` and **resets when you refresh
the page**. There is no server and nothing is written to disk or a browser storage API.
This was a deliberate choice for a portable, dependency-free demo — but it means nothing
persists between visits.

### To make it production-ready, you'd add a backend, for example:

1. **Database**: PostgreSQL/MySQL (or MongoDB) with tables/collections for `users`,
   `books`, `loans`, `reservations`.
2. **API**: Node.js + Express (or Django/Flask) exposing REST endpoints
   (`POST /api/login`, `GET /api/books`, `POST /api/loans`, etc.) with real password
   hashing (bcrypt) and session tokens (JWT) instead of the plaintext demo passwords here.
3. **Wire-up**: replace the direct `DB.*` object access in `js/app.js` with `fetch()`
   calls to those endpoints — the rendering functions can stay almost the same since
   they already work off arrays of plain objects.
4. **Auth**: move from "log in the demo user object" to real sessions/cookies or JWT
   stored server-side.

## Customizing

- **Catalog data**: edit the `books` array in `js/data.js`.
- **Rules**: loan length, fine rate, and max books per member are in `DB.rules`.
- **Branding/colors**: all design tokens are CSS variables at the top of `css/style.css`.
