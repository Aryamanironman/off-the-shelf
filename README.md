# Aryaman Sharma · Off the Shelf

Main portfolio: https://aryamanironman.github.io/
Mirror: https://aryaman-archive.vercel.app

A single-screen portfolio built as a shelf of 28 shrink-wrapped project boxes: 26 public GitHub repositories plus two local builds. The active box turns out in 3D to show its cover, the whole shelf reflects on the glossy floor beneath it, and opening a cover grows it into a full dossier.

## Run

```bash
npm install
npm run dev -- --host 0.0.0.0 --port 4180      # development, any device on the network
npm run build
npm run preview -- --host 0.0.0.0 --port 4180  # production preview, phone + desktop
```

## Features

- **Loading screen:** shelf-themed loader with 28 mini book spines filling, percent counter and a ReactBits ShinyText title, preloading the photo, covers and fonts
- **Scroll-driven book opening:** hardcover "Off the Shelf" cover with your LinkedIn photo → scroll rotates the book in 3D → back cover with About me → scroll again lifts the book away and reveals the project shelf
- **Physical hardcover:** 3D book box with cloth-textured boards, spine slab with bands + vertical title, page-block edges on three sides, hinge groove, endpaper bookplate glimpsed mid-turn, ribbon bookmark and idle float
- **Expanded About Me back cover:** three-paragraph bio, quick facts (based / study / next), stats, contact links and FULL BIO, all sized to fit desktop, phone and landscape
- **Book soundscape:** page-turn swishes at turn beats, quiet paper rustle while scrolling, landing thump + chime, shelf-reveal chord, loader sparkle chime, spine-hover ticks, plus the existing shelf tok, dossiers, theme and copy sounds
- **Book controls:** glass step rail (01 COVER / 02 ABOUT / 03 SHELF), scroll hints, back-cover contact links, FULL BIO opens the About sheet; click the logo in the shelf to return to the book

- **Glass UI:** floating frosted-glass top bar, category capsule, caption card over the reflection, arrows, footer pill, tooltip, dossier and About sheets (backdrop blur over the shelf), glass buttons and chips
- **Smooth motion:** staggered load-in, softer shelf spring (gliding between builds), eased wheel scrolling, smooth theme/color transitions, custom ring cursor
- **Curved 3D shelf + mirror floor:** boxes ride along a cylindrical arc that tightens and ripples in a travelling wave as you scroll, with 84 mirrored tapes tracking every transform live and fading into the floor
- **Dossiers:** description, metrics, stack tags, live/code links and a COPY LINK button (deep link `#project-id`)
- **About / Contact sheet:** bio, focus areas, UTS education, IBIS award, ID card, email, GitHub and LinkedIn
- **Light / dark themes:** toggle in the top bar, persisted, defaults to system preference, no flash on load
- **Sound effects:** synthesised Web Audio palette (wooden shelf tok, paper slide + chime, marimba pluck, theme pair, shuffle arp, copy bell) with a mute toggle; unlocks on first touch for iOS
- **Click sparks:** ReactBits ClickSpark burst on every click (respects reduced motion)
- **Spine hover tooltip + lifted spine** on desktop
- **Keyboard:** ← / → browse, Enter open, Esc close, R random, T theme, M mute, A about
- **Phone ready:** touch drag, swipe hint, safe-area insets, 320px support, landscape layout, PWA manifest + icons, Add to Home Screen
- **Sharing:** Open Graph / Twitter image and metadata (`public/og.png`)

## Stack

- Vite + React 19 + TypeScript
- ReactBits components fetched live from reactbits.dev: `Noise`, `BlurText`, `ClickSpark`
- Instrument Serif + Inter Tight + IBM Plex Mono via Google Fonts
- Web Audio API for all sound effects (no audio assets)
- Real screenshots in `public/projects/` (LinkedIn launch kit + live-demo captures)

## Structure

- `src/data/projects.ts`: all 28 builds, metrics, stack tags and links
- `src/App.tsx`: shelf 3D engine, mirror stage, caption, tabs, cursor, tooltip, theme and sound controls
- `src/components/CoverArt.tsx`: box cover, spine and poster artwork (typographic plate fallback when no screenshot)
- `src/components/DetailSheet.tsx`: project dossier dialog, copy link
- `src/components/AboutSheet.tsx`: about / contact sheet and ID card
- `src/lib/sound.ts`: synthesised sound effects
- `scripts/qa.py`: Playwright screenshots and QA checks (`shots/`)

## QR code and Apple Wallet

- Branded QR card: https://aryamanironman.github.io/qr.png (source in `public/qr.png`, vector `public/qr.svg`) - scanning opens the portfolio.
- Apple Wallet pass kit in `wallet/`: `pass.json` with a QR barcode to the portfolio, pass images and `build_pass.py`. Apple Wallet requires a pass signed with an Apple Developer Pass Type ID certificate; see `wallet/README.md` for signing instructions and no-developer-account options.
