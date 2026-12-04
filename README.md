# Halden Drapery

Website for a made-to-measure curtain company, built around interactive 3D curtains:

- **Intro curtain**: the site loads behind closed velvet curtains that draw open to reveal the page.
- **The window**: a window section where visitors drag the curtains closed. As daylight is shut out, the whole site dims into a dark theme. How dark depends on the fabric: blackout velvet goes fully dark, a sheer only softens the light.
- **Utah up close**: a close-up 3D swatch of the Utah jacquard under a lamp that follows the pointer, so the floats and metallic threads catch the light; pressing pushes into the cloth. Beside it, the studio photograph with a magnifier.
- **Colourways**: all eight Utah colourways; picking one changes it everywhere (close-up, window, intro uses Copper).

"Halden", the copy and contact details are placeholders. Utah colourway names are working names (see `lib/fabrics.ts`).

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
| `lib/fabrics.ts` | The Utah colourways: names, how much light each blocks, paths to its textures and photos. |
| `scripts/make_fabric_textures.py` | Turns product photos (`assets/utah/`) into seamless texture maps in `public/fabrics/utah/<id>/`. See below. |
| `components/three/` | React Three Fiber scenes: `IntroScene`, `WindowScene`, `SwatchScene` (close-up), the shared `CurtainPair`, fabric material and `Studio` lighting. |
| `components/IntroCurtain.tsx` | Intro sequence: a CSS curtain in the server HTML (no flash), then the 3D curtain takes over and opens. |
| `components/WindowRoom.tsx` | Window section: drag, slider, buttons, fabric chips. |
| `app/globals.css` | All styling. Theme colours are `color-mix()` blends driven by `--d` / `--t`. |

Fallbacks: without WebGL the curtains are flat CSS panels that still open and still dim the site; with `prefers-reduced-motion` the intro is skipped.

## Fabric textures from photos

The 3D cloth uses physically based materials built from the product photos:

- `albedo.webp`: the weave's colour with the photo's fold shading removed
- `normal.webp`: the thread relief, so light rakes across the floats
- `orm.webp`: roughness (green) and metallic yarn (blue), so copper, gold and silver threads glint
- plus `photo.webp`, `thumb.webp` and a small `swatch.webp` for the page

Draped photos can't be tiled directly, so the script stitches a new texture from small, in-focus, evenly lit patches of each photo (image quilting), then makes it seamless. To add a fabric or colourway: put the photo in `assets/<collection>/`, add it to `COLOURWAYS` in the script, run it, and add the entry to `lib/fabrics.ts`.

```bash
python3 scripts/make_fabric_textures.py   # needs Pillow and numpy
```

Best results come from photos shot straight on, evenly lit, with the cloth flatter than a product drape.

## Next steps

- Real brand, copy, fabric list and contact details
- Official Utah colourway names and specs (composition, width, weight, martindale)
- More collections through the same texture pipeline
- Connect the fitting request form (email service or API route)
- Product pages per fabric, quote builder
