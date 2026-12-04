# Halden Drapery

Website for a made-to-measure curtain company, built around interactive 3D curtains:

- **Intro curtain**: the site loads behind closed velvet curtains that draw open to reveal the page.
- **The window**: a window section where visitors drag the curtains closed. As daylight is shut out, the whole site dims into a dark theme. How dark depends on the fabric: blackout velvet goes fully dark, a sheer only softens the light.
- **Collection**: each fabric card can be hung at the window.

"Halden" and all copy, fabric specs and contact details are placeholders.

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- [Three.js](https://threejs.org) via [React Three Fiber](https://r3f.docs.pmnd.rs) for the curtains
- Fonts bundled from npm (`@fontsource`): Instrument Serif and Inter

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck
```

## How it is put together

| Path | What it does |
| --- | --- |
| `lib/curtain.ts` | The curtain shaping. Each panel is a plane grid reshaped every frame from how open it is, how fast it moves (the hem trails), a little wind, and the pointer pressing into the cloth. |
| `lib/light.ts` | Turns "how closed" into the site theme: sets `--d` (room darkness) and `--t` (text flips light) on `<html>`. |
| `lib/fabrics.ts` | The fabric list: colour, sheen, opacity and how much light each blocks. |
| `components/three/` | React Three Fiber scenes: `IntroScene`, `WindowScene`, and the shared `CurtainPair` and fabric material. |
| `components/IntroCurtain.tsx` | Intro sequence: a CSS curtain in the server HTML (no flash), then the 3D curtain takes over and opens. |
| `components/WindowRoom.tsx` | Window section: drag, slider, buttons, fabric chips. |
| `app/globals.css` | All styling. Theme colours are `color-mix()` blends driven by `--d` / `--t`. |

Fallbacks: without WebGL the curtains are flat CSS panels that still open and still dim the site; with `prefers-reduced-motion` the intro is skipped.

## Next steps

- Real brand, copy, fabric list and contact details
- Photo textures of the real fabrics on the 3D curtains
- Connect the fitting request form (email service or API route)
- Product pages per fabric, quote builder
