<div align="center">

# ✨ hamza-dev ✨

### A portfolio that refuses to be boring

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-v4-38B2AC?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

<br />

<img src="public/assets/logo/logo-dark-transparent.png" alt="hamza-dev logo" width="120" />

**Glass. Glow. Scroll magic. A tiny bug war.**  
Built because plain “hello I’m a developer” pages put everyone to sleep — including me.

<br />

[![GitHub](https://img.shields.io/badge/⭐_Star_this_repo-hamza--dev-ff69b4?style=for-the-badge&logo=github)](https://github.com/mrhamza794/hamza-dev)
[![Live](https://img.shields.io/badge/🌐_Open_the_site-Let's_go-7c3aed?style=for-the-badge)](https://github.com/mrhamza794/hamza-dev)

</div>

---

## 🎭 What even is this?

A **full-stack personal playground** dressed up as a portfolio.

You get:
- silky scroll
- a living 3D backdrop
- dark/light vibes
- a contact form that actually emails someone
- and a **bug-squashing mini-game** for when recruiters need a break from LinkedIn

> If a portfolio had a personality… this one would own a neon jacket and make dad jokes about `useEffect`.

---

## 🌈 Feature buffet

<table>
<tr>
<td width="50%">

### 🚀 Front of house
- Hero that actually *looks* like a brand
- About / Skills / Projects / Quote / Contact
- Glassmorphism that isn’t just “blur and pray”
- Dark + light themes (`next-themes`)
- Lenis smooth scroll + Framer Motion sparkle
- SEO basics (meta, sitemap, robots)

</td>
<td width="50%">

### 🕹️ Extra sauce
- Scroll-driven **Three.js** energy scene
- Contact form → MongoDB + Gmail
- Visitor vibes / analytics (when enabled)
- **Bug Game** with high scores (yes, really)
- Maintenance mode for “brb deploying chaos”
- Responsive enough for phone thumbs & desktop flex

</td>
</tr>
</table>

```text
   ✨ scroll ✨
      │
      ▼
 ┌─────────────┐
 │  3D cosmos  │  ← particles go brrr
 │  + glass UI │
 └─────────────┘
      │
      ▼
   🐛 squash bugs → flex on the leaderboard
```

---

## 🧰 Tech stack (the cool kids)

| Flavor | Ingredients |
|:------:|:------------|
| 🏗️ Framework | **Next.js 16** · **React 19** |
| 🎨 Style | **Tailwind CSS v4** · custom glass tokens |
| 🕺 Motion | Framer Motion · Lenis · a sprinkle of GSAP |
| 🌌 3D | three · `@react-three/fiber` · drei · postprocessing |
| 🗄️ Data | MongoDB + Mongoose |
| ✉️ Mail | Nodemailer (Gmail app password) |
| 🎯 Icons | Lucide · React Icons |

`postinstall` runs `patch-package` so Three/Fiber stay friends. Science.

---

## 🗺️ Map of the chaos

```text
src/
├── pages/          → home, maintenance, APIs
├── components/     → all the pretty pieces
├── hooks/          → scroll + tracking helpers
├── contexts/       → site settings brain
├── lib/            → content, models, mailer magic
└── styles/         → globals.css (glass tokens live here 💎)
```

---

## 🚀 Get it running (under 2 minutes, probably)

**You need:** Node 20+, npm, and a MongoDB (Atlas is fine).

```bash
git clone https://github.com/mrhamza794/hamza-dev.git
cd hamza-dev
cp .env.example .env   # or create .env from the block below
npm install
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** and admire your new shiny tab.

| Command | What it does |
|---------|----------------|
| `npm run dev` | Dev server with Turbopack turbo powers |
| `npm run build` | Production build (flex check) |
| `npm start` | Serve the built app |

---

## 🔐 Env vars (keep secrets secret)

Create a `.env` in the project root. **Don’t commit it.** Future you will thank past you.

```env
# Site
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# MongoDB
MONGO_URI=mongodb+srv://USER:PASS@HOST/?appName=Database

# Sessions / tokens
JWT_SECRET=make-this-long-and-spicy

# Contact form email
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=your-app-password
CONTACT_TO_EMAIL=you@gmail.com
```

<details>
<summary>💡 <b>Gmail tip</b> (click me)</summary>

<br/>

Use a Google **App Password**, not your real login password.  
Otherwise Gmail will ghost your contact form harder than a bad first date.

</details>

---

## 🎨 Make it yours

| Want to change… | Go poke… |
|-----------------|----------|
| Name, bio, socials, quote | `src/lib/constants.js` |
| Projects showcase | `src/components/Projects.jsx` |
| Skills grid | `src/components/Skills.jsx` |
| SEO / site meta | `src/lib/site.js` |
| Glass colors & vibes | `src/styles/globals.css` |

Fork it. Remix it. Add more neon. I won’t stop you.

---

## ☁️ Ship it

Works great on **Vercel**, **Netlify**, or any Node host that speaks Next.js:

```bash
npm run build
npm start
```

Remember to set the same env vars in production. Missing `MONGO_URI` = sad empty database noises.

---

## 🤝 Vibes & contributing

Found a bug? Squash it in the mini-game **and** open an issue. Dual XP.

1. Fork [hamza-dev](https://github.com/mrhamza794/hamza-dev)
2. Branch like a legend (`git checkout -b feature/more-sparkles`)
3. PR with a message that makes me smile

---

## 📜 License

Marked **private** in `package.json` for now.  
If it goes public, we’ll drop a proper `LICENSE` file and throw a tiny party 🎉

---

<div align="center">

### Built with caffeine, curiosity, and questionable CSS choices

**[⭐ Star on GitHub](https://github.com/mrhamza794/hamza-dev)** · **[🐛 Report a bug](https://github.com/mrhamza794/hamza-dev/issues)** · **[💬 Say hi](https://github.com/mrhamza794/hamza-dev/discussions)**

<br />

`console.log("thanks for scrolling this far 💜")`

</div>
