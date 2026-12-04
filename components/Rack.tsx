import { FABRICS } from "@/lib/fabrics";

const W = 1200;
const H = 440;
const RAIL = 34;
const N = 10;

const shade = (hex: string, k: number) => {
  const v = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

/** A showroom rail with lengths of each fabric hanging from it. */
export function Rack() {
  const widths = Array.from({ length: N }, (_, i) => 78 + ((i * 37) % 5) * 9);
  const gap = (W - 60 - widths.reduce((a, b) => a + b, 0)) / (N - 1);
  let x = 30;
  const strips = widths.map((w, i) => {
    const f = FABRICS[(i * 3) % FABRICS.length];
    const len = H - 40 - ((i * 53) % 4) * 38;
    const folds = 4 + (i % 3);
    const seg = w / (folds * 2);
    let d = `M${x} ${RAIL + 10} H${x + w} V${len}`;
    for (let k = folds * 2 - 1; k >= 0; k--) d += ` Q${x + seg * (k + 0.5)} ${len + (k % 2 ? 10 : -4)} ${x + seg * k} ${len}`;
    d += "Z";
    const strip = { id: `rack-${i}`, f, x, w, len, d, folds };
    x += w + gap;
    return strip;
  });

  return (
    <div className="rack" role="img" aria-label="A showroom rail with lengths of fabric hanging from it">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin meet">
        <defs>
          {strips.map((s) => (
            <linearGradient key={s.id} id={s.id}>
              {Array.from({ length: s.folds * 2 + 1 }, (_, k) => (
                <stop key={k} offset={`${(k / (s.folds * 2)) * 100}%`} stopColor={shade(s.f.color, k % 2 ? 1.18 : 0.72)} stopOpacity={s.f.opacity} />
              ))}
            </linearGradient>
          ))}
        </defs>
        <rect x={10} y={RAIL - 6} width={W - 20} height={8} rx={4} fill="#3a3f4c" />
        {strips.map((s) => (
          <g className="strip" key={s.id}>
            <ellipse cx={s.x + s.w / 2} cy={s.len + 14} rx={s.w / 2} ry={6} fill="rgba(0,0,0,.12)" />
            <path d={s.d} fill={`url(#${s.id})`} />
            <rect x={s.x + s.w / 2 - 3} y={RAIL - 4} width={6} height={16} rx={2} fill="#8a8f9c" />
          </g>
        ))}
      </svg>
    </div>
  );
}
