# Rithika Mandiv | Portfolio

Personal software engineering portfolio built with Next.js, TypeScript, and Tailwind CSS 4.

Live site: https://rithikamandiv.me

---

## Design

The site is a journey from one particle to a galaxy. It opens with a hydrogen atom that turns into a portrait made of dots, inside a cathedral of light. Scrolling flies through the "O" of the headline (`TechText`) into About, which sits inside the atom. Skills are energy levels, the projects run inside machines, every automated test is a light around a star, one line grows from the first school into the cable that powers the transmitter in Contact, and the footer ends in a galaxy.

Every colour comes from `lib/theme.ts`, and the accents follow the light that hydrogen gives off. Visitors who prefer less motion, and browsers without WebGL, get the same content as normal sections.

---

## Tech Stack

- Framework: Next.js (App Router) and React
- Language: TypeScript
- Styling: Tailwind CSS 4 (`@theme` design tokens)
- 3D and dots: Three.js with React Three Fiber (project scenes), and a small WebGL engine in `lib/dots/` (everything else)
- Animations: Framer Motion (scroll reveals and mobile menu), GSAP (splash screen)
- Typography: Bebas Neue, Fraunces, Inter, and Dancing Script loaded via `next/font/google`
- Deployment: Vercel with a Namecheap custom domain (`rithikamandiv.me`)

---

## Architecture

Pages and sections are React Server Components by default. Client boundaries are limited to interactive and animated UI:

- `components/layout/Navbar.tsx`: scroll spy, active section tracking, and mobile navigation menu
- `components/ui/Reveal.tsx`: scroll-triggered fade-up wrapper with `prefers-reduced-motion` support
- `components/ui/SplashScreen.tsx` (with `useSplashVisibility.ts`): the logo draws itself once per session. Every icon and the pointer come from `lib/logo.ts` through `node scripts/make-icons.mjs`
- `components/tests/`: one light per automated test around a star. `swarm.ts` says where everything is, `createSwarm.ts` runs it, and the names come from `content/tests.ts`
- `components/opening/`: the animated opening. `createOpening.ts` runs it, `cathedral.ts` and `shaders.ts` describe what is drawn, and `Opening.tsx` provides the layers
- `components/skills/`: the skills as energy levels. `EnergyLevels.tsx` holds the text and buttons, and `levelsCanvas.ts` draws the levels and the light behind them
- `components/history/`: one line through the history and Contact. `lineCanvas.ts` draws it, and `Lane.tsx` marks its places and shows a plain line without JavaScript
- `components/contact/`: the transmitter (`beacon.ts`, `createBeacon.ts`) and the cable that plugs into the contact cards (`cable.ts`, `ContactCable.tsx`). `AskPanel.tsx` is the dial of questions, answered from `content/answers.ts`, and it asks the transmitter to send through `transmit.ts`
- `components/layout/FooterGalaxy.tsx`: the galaxy in the footer, placed by `galaxy.ts`
- `components/ui/TechText.tsx`: interactive HTML5 canvas particle and glyph-drag headline

All structured portfolio copy, project entries, skills, education, certificates, and navigation links live in `content/portfolio.ts`. `lib/facts.ts` turns them into text for machines, which `/llms.txt` serves.

---

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server at `http://localhost:3000`:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run ESLint:

```bash
npm run lint
```

---

## Project Structure

```text
rithika-portfolio/
├── app/
│   ├── apple-icon.png
│   ├── favicon.ico
│   ├── globals.css
│   ├── icon.svg
│   ├── layout.tsx
│   ├── opengraph-image.alt.txt
│   ├── opengraph-image.jpg
│   └── page.tsx
├── components/
│   ├── contact/               # transmitter, cable and questions
│   ├── history/               # the line through Education and Certificates
│   ├── layout/                # menu and footer with the galaxy
│   ├── opening/               # atom, portrait, cathedral and About
│   ├── sections/              # one file per section of the page
│   ├── skills/                # energy levels
│   ├── system-map/            # project scenes in 3D
│   ├── tests/                 # star with one light per test
│   └── ui/                    # small shared parts
├── content/
│   ├── answers.ts             # questions and answers in Contact
│   ├── portfolio.ts           # all text
│   └── tests.ts               # names of all automated tests
├── lib/
│   ├── dots/                  # shared WebGL dot engine
│   ├── facts.ts               # the content as text for machines
│   ├── logo.ts                # shapes of the logo
│   └── theme.ts               # every colour
├── public/
│   ├── axon-mnist.bin         # trained network for the axon demo
│   ├── cursor.svg, cursor.png # made by scripts/make-icons.mjs
│   ├── portrait.webp          # source photo
│   ├── portrait-bust.webp     # cropped by scripts/portrait-dots.py
│   └── portrait-dots.bin      # made by scripts/portrait-dots.py
├── scripts/
│   ├── make-icons.mjs
│   └── portrait-dots.py
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
├── LICENSE
└── README.md
```

---

## Author

Rithika Mandiv
Software Engineering Undergraduate

---

## License

All rights reserved. This repository is made public for portfolio and demonstration purposes
only. No permission is granted to use, copy, modify, or distribute this code. See the LICENSE
file for details.
