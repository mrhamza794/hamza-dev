# hamza-dev

Full-stack developer portfolio built with **Next.js 16** and **React 19**. It combines a glassmorphism UI, dark/light themes, scroll-driven motion, a Three.js background scene, visitor analytics, a contact pipeline, a bug-squashing mini-game, and an admin panel (Google OAuth + OSM lead search).

---

## Features

### Public site
- **Hero + sections** — About, Developer Stats, Skills, Bug Game, Quote, Projects, Contact, Footer
- **Scroll-driven 3D background** — particle/energy scene (`HomeScrollScene`) with theme-aware glass overlays
- **Theming** — `next-themes` with shared glass tokens in `globals.css`
- **Motion** — Framer Motion + Lenis smooth scrolling; GSAP used where helpful
- **Contact form** — stores submissions in MongoDB and emails you via Gmail
- **Visitor tracking** — session + behavior analytics (when enabled in site settings)
- **Bug Game** — interactive game with persisted high scores
- **Maintenance mode** — can redirect the home page to `/maintenance`
- **SEO** — meta tags, sitemap, robots

### Admin panel (`/admin`)
- **Google sign-in** (NextAuth) limited to `ADMIN_GOOGLE_EMAIL`
- **Dashboard** — contacts, visitors, game stats overview
- **Contacts** — review/delete contact-form messages (themed delete modal, bulk/selected delete)
- **OSM Leads** — city search via Nominatim/Overpass, save leads, email templates, CSV export, **resume interrupted searches**
- **Visitors** — tracking data table
- **Game** — manage scores
- **Settings** — site toggles, password change, visitor wipe

---

## Tech stack

| Area | Packages |
|------|----------|
| Framework | Next.js 16 (Pages Router + small App Router auth route), React 19 |
| Styling | Tailwind CSS v4, PostCSS, `tw-animate-css` |
| Motion | Framer Motion, Lenis, GSAP |
| 3D | three, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` |
| Auth | next-auth (Google), JWT/cookies for legacy admin sessions |
| Data | MongoDB + Mongoose |
| Email | Nodemailer (Gmail app password) |
| Admin charts | Recharts |
| Icons | Lucide React, React Icons |

`postinstall` runs `patch-package` (includes a Fiber patch for deprecated `THREE.Clock` usage).

---

## Project structure

```
src/
├── app/
│   └── api/auth/[...nextauth]/route.js   # NextAuth (App Router)
├── pages/
│   ├── _app.jsx / _document.jsx
│   ├── index.jsx                          # Public home
│   ├── maintenance.jsx
│   ├── admin/                             # Dashboard, contacts, leads, visitors, game, settings
│   └── api/                               # Contact, visitors, game, admin, OSM APIs
├── components/                            # Public UI + admin/*
├── hooks/                                 # Scroll, tracking, GSAP helpers
├── contexts/                              # Site settings context
├── lib/
│   ├── models/                            # Contact, Visitor, GameScore, OsmLead, jobs…
│   ├── osm/                               # Nominatim, Overpass, bbox, search jobs
│   ├── auth.js / requireAdmin.js          # NextAuth + admin guards
│   └── constants.js / site.js / mailer…   # Content + shared helpers
└── styles/globals.css                     # Theme, glass system, utilities
```

---

## Getting started

**Requirements:** Node.js 20+, npm, MongoDB (Atlas or local).

```bash
git clone <your-repo-url>
cd hamza-dev
cp .env.example .env   # or create .env from the template below
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).  
`npm install` runs `patch-package` automatically via `postinstall`.

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve production build |

---

## Environment variables

Create a `.env` (or `.env.local`) in the project root. **Do not commit secrets.**

```env
# Site
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_ADMIN_PATH=/admin

# MongoDB
MONGO_URI=mongodb+srv://USER:PASS@HOST/?appName=Database
# Optional fallbacks if SRV DNS fails:
# MONGO_URI_DIRECT=mongodb://...
# MONGO_DNS_SERVERS=8.8.8.8,1.1.1.1

# Auth / sessions
JWT_SECRET=long-random-string
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=long-random-string
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
ADMIN_GOOGLE_EMAIL=you@gmail.com

# Optional password bootstrap for legacy admin credentials
# ADMIN_EMAIL=you@gmail.com
# ADMIN_PASSWORD=temporary-password

# Email (contact form + admin/lead mail)
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=your-app-password
CONTACT_TO_EMAIL=you@gmail.com
# LEAD_EMAIL_SENDER_NAME=Hamza Choudhary
```

### Google OAuth (admin login)

In [Google Cloud Console](https://console.cloud.google.com/) → Credentials → OAuth 2.0 Client:

| Setting | Local example |
|---------|----------------|
| Authorized JavaScript origins | `http://localhost:3000` |
| Authorized redirect URIs | `http://localhost:3000/api/auth/callback/google` |

Production: use your live origin and  
`https://YOUR_DOMAIN/api/auth/callback/google`.  
`NEXTAUTH_URL` must match that domain.

Only `ADMIN_GOOGLE_EMAIL` can sign in with Google.

---

## Customization

1. **Copy / branding** — `src/lib/constants.js` (name, bio, socials, quote, etc.)
2. **Projects** — `src/components/Projects.jsx`
3. **Skills** — `src/components/Skills.jsx`
4. **SEO / site meta** — `src/lib/site.js` and `_app.jsx`
5. **Glass / theme** — `src/styles/globals.css` (`--glass-*` tokens)
6. **Site toggles** — Admin → Settings (analytics, contacts, maintenance)

---

## Deployment

Deploy on **Vercel**, **Netlify**, or any Node host that supports Next.js:

```bash
npm run build
npm start
```

Set all production env vars on the host (especially `MONGO_URI`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, Google OAuth client, and Gmail).  
Add the production redirect URI in Google Cloud Console.

---

## License

This repository is marked **private** in `package.json`. If you open-source it, add a `LICENSE` file and update this section.
