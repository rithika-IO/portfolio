# Rithika Mandiv | Portfolio

Personal software engineering portfolio built with Next.js, TypeScript, and Tailwind CSS 4.

Live site: https://rithikamandiv.me

---

## Design

The site is a journey from one particle to a galaxy. It opens with a hydrogen atom that turns into a portrait made of dots, inside a cathedral of light. Scrolling flies through the "O" of the headline (`TechText`) into About, which sits inside the atom. Skills are energy levels, the projects run inside machines, every automated test is a light around a star, one line grows from the first school into the cable that powers the transmitter in Contact, and the last human looks at a galaxy in the footer.

Around the facts runs a made-up story: someone in the far future finds the record of an early engineer. Each section opens with one line of it, six imagined descendants of humanity stand in a gallery, and a scale on the right edge climbs from today's civilization to one with a whole galaxy (the Kardashev scale). Every figure is an original design.

Every colour comes from `lib/theme.ts`, and the accents follow the light that hydrogen gives off. Visitors who prefer less motion, and browsers without WebGL, get the same content as normal sections.

---

## Tech Stack

- Framework: Next.js (App Router) and React
- Language: TypeScript
- Styling: Tailwind CSS 4 (`@theme` design tokens)
- 3D and dots: Three.js with React Three Fiber (project scenes), and a small WebGL engine in `lib/dots/` (everything else)
- Animations: Framer Motion (scroll reveals and mobile menu), GSAP (splash screen)
- Typography: Bebas Neue, Fraunces, Inter, Dancing Script, and Pirata One loaded via `next/font/google`
- Deployment: Vercel with a Namecheap custom domain (`rithikamandiv.me`)

---

## Architecture

Pages and sections are React Server Components by default. Client boundaries are limited to interactive and animated UI:

- `components/layout/Navbar.tsx`: scroll spy, active section tracking, and mobile navigation menu
- `components/ui/Reveal.tsx`: scroll-triggered fade-up wrapper with `prefers-reduced-motion` support
- `components/ui/SplashScreen.tsx` (with `useSplashVisibility.ts`): once per session, two keepers guard a gate with the logo as its lock, and we fly through it into the page. `components/splash/` builds the gate (`gateDots.ts`), moves it (`gateShader.ts`) and plays it (`createGate.ts`). Every icon and the pointer come from `lib/logo.ts` through `node scripts/make-icons.mjs`
- `components/tests/`: one light per automated test around a star. `swarm.ts` says where everything is, `createSwarm.ts` runs it, and the names come from `content/tests.ts`
- `components/opening/`: the animated opening. `createOpening.ts` runs it, `cathedral.ts` and `shaders.ts` describe what is drawn, and `Opening.tsx` provides the layers
- `components/skills/`: the skills as energy levels. `EnergyLevels.tsx` holds the text and buttons, and `levelsCanvas.ts` draws the levels and the light behind them
- `components/history/`: one line through the history and Contact. `lineCanvas.ts` draws it, and `Lane.tsx` marks its places and shows a plain line without JavaScript
- `components/contact/`: the transmitter (`beacon.ts`, `createBeacon.ts`) and the lamp on a chain (`chain.ts`, `ContactLamp.tsx`) that swings into the contact window under the mouse (`ChannelWindow.tsx`).
- `components/helper/`: the button in the corner (`Helper.tsx`) and the panel that it opens. The ready questions are answered from `content/answers.ts`, and everything else goes to `/api/ask`. `OpenHelperButton.tsx` opens it from Contact
- `app/api/ask/route.ts` with `lib/ask/`: answers those questions. `rules.ts` checks what comes in, `prompt.ts` gives the model the text of `lib/facts.ts` and the rules, and `model.ts` asks Cloudflare Workers AI, with a second model as backup
- `components/figures/`: sculptures made of dots. `scripts/statues.py` sculpts them, `figureDots.ts` reads and lights them, and `createFigures.ts` runs them. Used by `Gallery.tsx`, `MakersHand.tsx` in Skills, `Listener.tsx` in Contact and `LastHuman.tsx` in the footer. The stone keepers in the first hall use the same files, in `system-map/parts/Keepers.tsx`
- `components/sections/Cv.tsx`: the CV as two leaves. After a change to the CV, run `python3 scripts/cv.py path/to/cv.pdf` (needs PyMuPDF, Pillow and LibreOffice's Carlito font). It writes the public PDF without phone numbers and referees, and the pictures of its pages. Never put the original file in this repository
- `components/layout/CivilizationScale.tsx`: the scale on the right edge. `content/lore.ts` says which section reaches which type
- `components/layout/FooterGalaxy.tsx`: the galaxy in the footer, placed by `galaxy.ts`. `placeHuman.ts` places the last human in front of it, and the galaxy keeps the stars behind it dark
- `components/ui/Plaque.tsx`: the frame of the project cards. Their rows come from `stack` in `content/portfolio.ts`
- `components/history/LancetWindow.tsx`: the gothic window around the line. Every row draws its own part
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

### The AI answers

Create `.env.local` with a free [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) key. Without it the text box in the helper is hidden, and everything else works.

```bash
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
```

With `npm run dev` running, `node scripts/ask-test.mjs` asks the model 24 questions and checks the answers. On Vercel, set both variables before building, and add a firewall rule that limits how often one address may call `/api/ask`.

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
│   ├── figures/               # sculptures made of dots, and the gallery
│   ├── helper/                # questions and answers in the corner
│   ├── history/               # the line through Education and Certificates
│   ├── layout/                # menu and footer with the galaxy
│   ├── opening/               # atom, portrait, cathedral and About
│   ├── sections/              # one file per section of the page
│   ├── skills/                # energy levels
│   ├── splash/                # the gate before the page
│   ├── system-map/            # project scenes in 3D
│   ├── tests/                 # star with one light per test
│   └── ui/                    # small shared parts
├── content/
│   ├── answers.ts             # ready questions of the helper
│   ├── lore.ts                # the made-up story and the scale
│   ├── portfolio.ts           # all text
│   └── tests.ts               # names of all automated tests
├── lib/
│   ├── dots/                  # shared WebGL dot engine
│   ├── ask/                   # rules, prompt and model behind /api/ask
│   ├── facts.ts               # the content as text for machines
│   ├── logo.ts                # shapes of the logo
│   └── theme.ts               # every colour
├── public/
│   ├── axon-mnist.bin         # trained network for the axon demo
│   ├── cv/, Rithika_Mandiv_CV.pdf  # made by scripts/cv.py
│   ├── cursor.svg, cursor.png # made by scripts/make-icons.mjs
│   ├── portrait.webp          # source photo
│   ├── portrait-bust.webp     # cropped by scripts/portrait-dots.py
│   ├── portrait-dots.bin      # made by scripts/portrait-dots.py
│   └── statues/               # made by scripts/statues.py
├── scripts/
│   ├── cv.py                  # the public CV and its pictures
│   ├── make-icons.mjs
│   ├── portrait-dots.py
│   └── statues.py             # sculpts every figure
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
